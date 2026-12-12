package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.security.PasswordPolicyValidator;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.LocaleCode;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.exception.BusinessException;
import com.equimeal.reference.entity.District;
import com.equimeal.reference.repository.DistrictRepository;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.UserProfile;
import com.equimeal.user.repository.UserProfileRepository;
import com.equimeal.user.repository.UserRepository;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Provisions internal {@link UserRole#ADMIN} accounts strictly through explicit operator tooling.
 * Never exposed via HTTP controllers and never creates default credentials on startup.
 */
@Service
public class AdminProvisioningService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final DistrictRepository districtRepository;
    private final PasswordPolicyValidator passwordPolicyValidator;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public AdminProvisioningService(
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            DistrictRepository districtRepository,
            PasswordPolicyValidator passwordPolicyValidator,
            PasswordEncoder passwordEncoder,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.districtRepository = districtRepository;
        this.passwordPolicyValidator = passwordPolicyValidator;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional
    public UUID provisionAdmin(String rawEmail, String rawPassword, String fullName, String districtCode) {
        if (rawEmail == null || rawEmail.isBlank()) {
            throw new BusinessException("Administrator email is required.", HttpStatus.BAD_REQUEST, "VALIDATION_ERROR");
        }
        String normalizedEmail = rawEmail.trim().toLowerCase(Locale.ROOT);
        String trimmedName = fullName == null ? "" : fullName.trim();
        if (trimmedName.length() < 2 || trimmedName.length() > 150) {
            throw new BusinessException(
                    "Administrator full name must be between 2 and 150 characters.",
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR"
            );
        }

        passwordPolicyValidator.validateContextualStrength(rawPassword, normalizedEmail, trimmedName);

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new BusinessException(
                    "An account with this email already exists.",
                    HttpStatus.CONFLICT,
                    "ADMIN_EMAIL_ALREADY_EXISTS"
            );
        }

        String code = (districtCode == null || districtCode.isBlank()) ? "LK-11" : districtCode.trim();
        District district = districtRepository.findByCode(code)
                .orElseThrow(() -> new BusinessException(
                        "District code not found: " + code,
                        HttpStatus.BAD_REQUEST,
                        "INVALID_DISTRICT"
                ));

        String encodedHash = passwordEncoder.encode(rawPassword);
        User admin = new User(normalizedEmail, encodedHash, UserRole.ADMIN);
        admin.setStatus(AccountStatus.ACTIVE);
        admin.setEmailVerified(true);
        admin.setPreferredLocale(LocaleCode.EN);
        admin = userRepository.saveAndFlush(admin);

        UserProfile profile = new UserProfile(admin, trimmedName, district);
        userProfileRepository.saveAndFlush(profile);

        auditService.recordWithinCurrentTransaction(
                admin,
                "AUTH_ADMIN_PROVISIONED",
                "USER",
                admin.getId(),
                Map.of("districtCode", district.getCode(), "emailHashPrefix", AuditService.hashIdentifierPrefix(normalizedEmail)),
                "cli-local"
        );
        return admin.getId();
    }
}
