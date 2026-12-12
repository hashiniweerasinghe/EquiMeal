package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.dto.RegisterRequest;
import com.equimeal.auth.entity.UserSecurityToken;
import com.equimeal.auth.repository.UserSecurityTokenRepository;
import com.equimeal.auth.security.SecurityTokenGenerator;
import com.equimeal.common.config.AppProperties;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.DonorType;
import com.equimeal.common.enums.LocaleCode;
import com.equimeal.common.enums.SecurityTokenType;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.common.exception.BusinessException;
import com.equimeal.reference.entity.District;
import com.equimeal.user.entity.DonorProfile;
import com.equimeal.user.entity.NgoProfile;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.UserProfile;
import com.equimeal.user.entity.VolunteerProfile;
import com.equimeal.user.repository.DonorProfileRepository;
import com.equimeal.user.repository.NgoProfileRepository;
import com.equimeal.user.repository.UserProfileRepository;
import com.equimeal.user.repository.UserRepository;
import com.equimeal.user.repository.VolunteerProfileRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Executes transactional persistence for validated registrations across users, profiles,
 * hashed verification tokens, audit logs, and post-commit verification email dispatch.
 */
@Service
public class RegistrationPersistenceService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final DonorProfileRepository donorProfileRepository;
    private final NgoProfileRepository ngoProfileRepository;
    private final VolunteerProfileRepository volunteerProfileRepository;
    private final UserSecurityTokenRepository userSecurityTokenRepository;
    private final SecurityTokenGenerator securityTokenGenerator;
    private final ApplicationEventPublisher eventPublisher;
    private final AuditService auditService;
    private final AppProperties appProperties;

    public RegistrationPersistenceService(
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            DonorProfileRepository donorProfileRepository,
            NgoProfileRepository ngoProfileRepository,
            VolunteerProfileRepository volunteerProfileRepository,
            UserSecurityTokenRepository userSecurityTokenRepository,
            SecurityTokenGenerator securityTokenGenerator,
            ApplicationEventPublisher eventPublisher,
            AuditService auditService,
            AppProperties appProperties
    ) {
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.donorProfileRepository = donorProfileRepository;
        this.ngoProfileRepository = ngoProfileRepository;
        this.volunteerProfileRepository = volunteerProfileRepository;
        this.userSecurityTokenRepository = userSecurityTokenRepository;
        this.securityTokenGenerator = securityTokenGenerator;
        this.eventPublisher = eventPublisher;
        this.auditService = auditService;
        this.appProperties = appProperties;
    }

    @Transactional
    public Optional<UUID> createAccountIfEmailAbsent(
            RegisterRequest request,
            String normalizedEmail,
            String encodedPasswordHash,
            District district,
            String clientIp
    ) {
        Optional<User> existing = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (existing.isPresent()) {
            return Optional.of(existing.get().getId());
        }

        User user = new User(normalizedEmail, encodedPasswordHash, request.role());
        user.setStatus(AccountStatus.PENDING_VERIFICATION);
        user.setEmailVerified(false);
        user.setPreferredLocale(request.preferredLocale() != null ? request.preferredLocale() : LocaleCode.EN);
        User savedUser = userRepository.saveAndFlush(user);

        UserProfile userProfile = new UserProfile(savedUser, request.fullName().trim(), district);
        userProfile.setPhone(normalizeOptionalText(request.phone()));
        userProfile.setAddressLine(normalizeOptionalText(request.addressLine()));
        userProfileRepository.saveAndFlush(userProfile);

        persistRoleProfile(savedUser, request);
        String rawVerificationToken = persistEmailVerificationToken(savedUser);

        auditService.recordWithinCurrentTransaction(
                null,
                "AUTH_USER_REGISTERED",
                "USER",
                savedUser.getId(),
                Map.of(
                        "role", savedUser.getRole().name(),
                        "districtCode", district.getCode(),
                        "emailHashPrefix", AuditService.hashIdentifierPrefix(normalizedEmail)
                ),
                clientIp
        );

        // Held strictly in-memory so verification email fires only after database transaction commits.
        eventPublisher.publishEvent(new VerificationEmailRequestedEvent(
                savedUser.getId(),
                savedUser.getEmail(),
                userProfile.getFullName(),
                rawVerificationToken,
                clientIp
        ));
        return Optional.empty();
    }

    private void persistRoleProfile(User savedUser, RegisterRequest request) {
        UserRole role = savedUser.getRole();
        if (role == UserRole.DONOR) {
            RegisterRequest.DonorRegistrationDetails details = request.donorProfile();
            DonorType donorType = details.donorType();
            DonorProfile donorProfile = new DonorProfile(savedUser, donorType);
            donorProfile.setOrganizationName(normalizeOptionalText(details.organizationName()));
            donorProfile.setBusinessRegNo(normalizeOptionalText(details.businessRegNo()));
            donorProfile.setVerificationStatus(VerificationStatus.UNVERIFIED);
            donorProfileRepository.saveAndFlush(donorProfile);
            return;
        }

        if (role == UserRole.NGO) {
            RegisterRequest.NgoRegistrationDetails details = request.ngoProfile();
            String regNo = details.registrationNumber().trim();
            if (ngoProfileRepository.existsByRegistrationNumber(regNo)) {
                throw new BusinessException(
                        "An organization with these registration details cannot be onboarded with this submission.",
                        HttpStatus.CONFLICT,
                        "NGO_REGISTRATION_CONFLICT"
                );
            }
            NgoProfile ngoProfile = new NgoProfile(
                    savedUser,
                    details.organizationName().trim(),
                    regNo,
                    details.ngoType().trim()
            );
            ngoProfile.setCapacityServings(details.capacityServings());
            ngoProfile.setVerificationStatus(VerificationStatus.PENDING);
            ngoProfileRepository.saveAndFlush(ngoProfile);
            return;
        }

        if (role == UserRole.VOLUNTEER) {
            VolunteerProfile volunteerProfile = new VolunteerProfile(savedUser);
            volunteerProfile.setVerificationStatus(VerificationStatus.PENDING);
            volunteerProfileRepository.saveAndFlush(volunteerProfile);
        }
    }

    private String persistEmailVerificationToken(User savedUser) {
        SecurityTokenGenerator.IssuedToken issuedToken = securityTokenGenerator.generateVerificationToken();
        long ttlHours = appProperties.security().emailVerificationTokenTtlHours();
        Instant expiresAt = Instant.now().plus(ttlHours, ChronoUnit.HOURS);

        UserSecurityToken token = new UserSecurityToken(
                savedUser,
                issuedToken.tokenHash(),
                SecurityTokenType.EMAIL_VERIFICATION,
                expiresAt
        );
        userSecurityTokenRepository.saveAndFlush(token);
        return issuedToken.rawToken();
    }

    private static String normalizeOptionalText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
