package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.dto.RegisterRequest;
import com.equimeal.auth.dto.RegisterResponse;
import com.equimeal.auth.security.Argon2ConcurrencyGuard;
import com.equimeal.auth.security.PasswordPolicyValidator;
import com.equimeal.auth.security.RegistrationRateLimiter;
import com.equimeal.common.enums.DonorType;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.exception.BusinessException;
import com.equimeal.reference.entity.District;
import com.equimeal.reference.repository.DistrictRepository;
import com.equimeal.user.entity.User;
import com.equimeal.user.repository.UserRepository;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Coordinates registration validation, timing-consistent Argon2id password hashing,
 * bounded rate limiting, role policy enforcement, and enumeration-resistant persistence.
 */
@Service
public class AuthRegistrationService {

    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[0-9][0-9\\s-]{6,20}$");

    private final UserRepository userRepository;
    private final DistrictRepository districtRepository;
    private final PasswordEncoder passwordEncoder;
    private final Argon2ConcurrencyGuard argon2ConcurrencyGuard;
    private final PasswordPolicyValidator passwordPolicyValidator;
    private final RegistrationRateLimiter registrationRateLimiter;
    private final RegistrationPersistenceService registrationPersistenceService;
    private final AuditService auditService;

    public AuthRegistrationService(
            UserRepository userRepository,
            DistrictRepository districtRepository,
            PasswordEncoder passwordEncoder,
            Argon2ConcurrencyGuard argon2ConcurrencyGuard,
            PasswordPolicyValidator passwordPolicyValidator,
            RegistrationRateLimiter registrationRateLimiter,
            RegistrationPersistenceService registrationPersistenceService,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.districtRepository = districtRepository;
        this.passwordEncoder = passwordEncoder;
        this.argon2ConcurrencyGuard = argon2ConcurrencyGuard;
        this.passwordPolicyValidator = passwordPolicyValidator;
        this.registrationRateLimiter = registrationRateLimiter;
        this.registrationPersistenceService = registrationPersistenceService;
        this.auditService = auditService;
    }

    public RegisterResponse register(RegisterRequest request, String clientIp) {
        if (request.role() == UserRole.ADMIN) {
            auditService.recordIndependentEvent(
                    null,
                    "AUTH_REGISTER_ADMIN_REJECTED",
                    "AUTH",
                    null,
                    Map.of("role", UserRole.ADMIN.name()),
                    clientIp
            );
            throw new BusinessException(
                    "Administrator accounts cannot be created through public registration.",
                    HttpStatus.FORBIDDEN,
                    "ADMIN_REGISTRATION_FORBIDDEN"
            );
        }

        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        registrationRateLimiter.checkAndConsume(clientIp, normalizedEmail);

        passwordPolicyValidator.validateContextualStrength(
                request.password(),
                normalizedEmail,
                request.fullName()
        );
        validateProfileDetails(request);

        District district = districtRepository.findById(request.districtId())
                .orElseThrow(() -> new BusinessException(
                        "Request validation failed",
                        HttpStatus.BAD_REQUEST,
                        "VALIDATION_ERROR",
                        Map.of("districtId", "Selected district is invalid")
                ));

        // Always compute Argon2id hash before email existence lookup to equalize response timing.
        String encodedPasswordHash = argon2ConcurrencyGuard.execute(() -> passwordEncoder.encode(request.password()));

        try {
            registrationPersistenceService.createAccountIfEmailAbsent(
                    request,
                    normalizedEmail,
                    encodedPasswordHash,
                    district,
                    clientIp
            ).ifPresent(duplicateUserId -> auditService.recordIndependentEvent(
                    null,
                    "AUTH_REGISTER_DUPLICATE_ATTEMPT",
                    "USER",
                    duplicateUserId,
                    Map.of(
                            "requestedRole", request.role().name(),
                            "emailHashPrefix", AuditService.hashIdentifierPrefix(normalizedEmail)
                    ),
                    clientIp
            ));
        } catch (DataIntegrityViolationException ex) {
            handleConcurrentConflict(ex, normalizedEmail, request.role(), clientIp);
        }

        return RegisterResponse.accepted();
    }

    private void validateProfileDetails(RegisterRequest request) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();

        if (request.phone() != null && !request.phone().isBlank()) {
            String trimmedPhone = request.phone().trim();
            if (!PHONE_PATTERN.matcher(trimmedPhone).matches()) {
                fieldErrors.put("phone", "Please enter a valid phone number");
            }
        }

        if (request.role() == UserRole.DONOR) {
            RegisterRequest.DonorRegistrationDetails donor = request.donorProfile();
            if (donor == null || donor.donorType() == null) {
                fieldErrors.put("donorProfile.donorType", "Donor type is required for donor registration");
            } else if (donor.donorType() != DonorType.INDIVIDUAL
                    && (donor.organizationName() == null || donor.organizationName().isBlank())) {
                fieldErrors.put(
                        "donorProfile.organizationName",
                        "Organization name is required for business or hospitality donors"
                );
            }
        }

        if (request.role() == UserRole.NGO) {
            RegisterRequest.NgoRegistrationDetails ngo = request.ngoProfile();
            if (ngo == null) {
                fieldErrors.put("ngoProfile", "NGO details are required for NGO registration");
            }
        }

        if (!fieldErrors.isEmpty()) {
            throw new BusinessException(
                    "Request validation failed",
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    fieldErrors
            );
        }
    }

    private void handleConcurrentConflict(
            DataIntegrityViolationException ex,
            String normalizedEmail,
            UserRole requestedRole,
            String clientIp
    ) {
        User existing = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);
        if (existing != null) {
            auditService.recordIndependentEvent(
                    null,
                    "AUTH_REGISTER_DUPLICATE_ATTEMPT",
                    "USER",
                    existing.getId(),
                    Map.of(
                            "requestedRole", requestedRole.name(),
                            "emailHashPrefix", AuditService.hashIdentifierPrefix(normalizedEmail)
                    ),
                    clientIp
            );
            return;
        }
        String message = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : "";
        if (message != null && message.contains("uq_ngo_profiles_reg_no")) {
            throw new BusinessException(
                    "An organization with these registration details cannot be onboarded with this submission.",
                    HttpStatus.CONFLICT,
                    "NGO_REGISTRATION_CONFLICT"
            );
        }
        throw ex;
    }
}
