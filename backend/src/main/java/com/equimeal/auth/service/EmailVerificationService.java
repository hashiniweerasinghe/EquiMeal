package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.dto.VerifyEmailResponse;
import com.equimeal.auth.entity.UserSecurityToken;
import com.equimeal.auth.exception.AccountLifecycleException;
import com.equimeal.auth.exception.TokenInvalidException;
import com.equimeal.auth.repository.UserSecurityTokenRepository;
import com.equimeal.auth.security.AuthRateLimiter;
import com.equimeal.auth.security.SecurityTokenGenerator;
import com.equimeal.common.config.AppProperties;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.SecurityTokenType;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.user.entity.NgoProfile;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.UserProfile;
import com.equimeal.user.entity.VolunteerProfile;
import com.equimeal.user.repository.NgoProfileRepository;
import com.equimeal.user.repository.UserProfileRepository;
import com.equimeal.user.repository.UserRepository;
import com.equimeal.user.repository.VolunteerProfileRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Implements single-use atomic email verification consumption, account activation transitions,
 * and enumeration-resistant, cooldown-enforced verification email resends.
 */
@Service
public class EmailVerificationService {

    private final UserSecurityTokenRepository userSecurityTokenRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final NgoProfileRepository ngoProfileRepository;
    private final VolunteerProfileRepository volunteerProfileRepository;
    private final SecurityTokenGenerator securityTokenGenerator;
    private final ApplicationEventPublisher eventPublisher;
    private final AuthRateLimiter authRateLimiter;
    private final AuditService auditService;
    private final TransactionTemplate transactionTemplate;
    private final AppProperties.Security securityConfig;
    private final Clock clock;

    @Autowired
    public EmailVerificationService(
            UserSecurityTokenRepository userSecurityTokenRepository,
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            NgoProfileRepository ngoProfileRepository,
            VolunteerProfileRepository volunteerProfileRepository,
            SecurityTokenGenerator securityTokenGenerator,
            ApplicationEventPublisher eventPublisher,
            AuthRateLimiter authRateLimiter,
            AuditService auditService,
            TransactionTemplate transactionTemplate,
            AppProperties appProperties
    ) {
        this(
                userSecurityTokenRepository,
                userRepository,
                userProfileRepository,
                ngoProfileRepository,
                volunteerProfileRepository,
                securityTokenGenerator,
                eventPublisher,
                authRateLimiter,
                auditService,
                transactionTemplate,
                appProperties,
                Clock.systemUTC()
        );
    }

    public EmailVerificationService(
            UserSecurityTokenRepository userSecurityTokenRepository,
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            NgoProfileRepository ngoProfileRepository,
            VolunteerProfileRepository volunteerProfileRepository,
            SecurityTokenGenerator securityTokenGenerator,
            ApplicationEventPublisher eventPublisher,
            AuthRateLimiter authRateLimiter,
            AuditService auditService,
            TransactionTemplate transactionTemplate,
            AppProperties appProperties,
            Clock clock
    ) {
        this.userSecurityTokenRepository = userSecurityTokenRepository;
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.ngoProfileRepository = ngoProfileRepository;
        this.volunteerProfileRepository = volunteerProfileRepository;
        this.securityTokenGenerator = securityTokenGenerator;
        this.eventPublisher = eventPublisher;
        this.authRateLimiter = authRateLimiter;
        this.auditService = auditService;
        this.transactionTemplate = transactionTemplate;
        this.securityConfig = appProperties.security();
        this.clock = clock;
    }

    public VerifyEmailResponse verifyEmail(String rawToken, String clientIp) {
        authRateLimiter.checkVerifyEmail(clientIp);
        if (rawToken == null || rawToken.isBlank()) {
            throw new TokenInvalidException(
                    HttpStatus.BAD_REQUEST,
                    "VERIFICATION_TOKEN_INVALID",
                    "Verification token is invalid."
            );
        }

        String tokenHash = SecurityTokenGenerator.sha256Hex(rawToken.trim());
        try {
            return transactionTemplate.execute(status -> executeVerifyLocked(tokenHash, clientIp));
        } catch (PendingVerificationAuditException ex) {
            // Persist security audit strictly AFTER inner transaction releases row locks.
            auditService.recordIndependentEvent(
                    null,
                    ex.getAction(),
                    ex.getEntityType(),
                    ex.getEntityId(),
                    Map.of("reason", ex.getReason()),
                    clientIp
            );
            throw ex.getClientException();
        }
    }

    private VerifyEmailResponse executeVerifyLocked(String tokenHash, String clientIp) {
        UserSecurityToken token = userSecurityTokenRepository
                .findLockedByTokenHashAndTokenType(tokenHash, SecurityTokenType.EMAIL_VERIFICATION)
                .orElse(null);

        if (token == null) {
            throw new PendingVerificationAuditException(
                    "AUTH_EMAIL_VERIFICATION_FAILED",
                    "SECURITY_TOKEN",
                    null,
                    "UNKNOWN_TOKEN",
                    new TokenInvalidException(
                            HttpStatus.BAD_REQUEST,
                            "VERIFICATION_TOKEN_INVALID",
                            "Verification token is invalid."
                    )
            );
        }

        Instant now = clock.instant();
        User user = token.getUser();

        if (token.getUsedAt() != null) {
            throw new PendingVerificationAuditException(
                    "AUTH_EMAIL_VERIFICATION_FAILED",
                    "USER",
                    user.getId(),
                    "TOKEN_ALREADY_USED",
                    new TokenInvalidException(
                            HttpStatus.BAD_REQUEST,
                            "VERIFICATION_TOKEN_USED",
                            "Verification link has already been used."
                    )
            );
        }

        if (!token.getExpiresAt().isAfter(now)) {
            throw new PendingVerificationAuditException(
                    "AUTH_EMAIL_VERIFICATION_FAILED",
                    "USER",
                    user.getId(),
                    "TOKEN_EXPIRED",
                    new TokenInvalidException(
                            HttpStatus.BAD_REQUEST,
                            "VERIFICATION_TOKEN_EXPIRED",
                            "Verification link has expired. Please request a new verification email."
                    )
            );
        }

        if (user.getStatus() == AccountStatus.SUSPENDED || user.getStatus() == AccountStatus.DEACTIVATED) {
            throw new PendingVerificationAuditException(
                    "AUTH_EMAIL_VERIFICATION_DENIED",
                    "USER",
                    user.getId(),
                    user.getStatus().name(),
                    new AccountLifecycleException(
                            HttpStatus.FORBIDDEN,
                            "ACCOUNT_RESTRICTED",
                            "This account cannot be verified while restricted."
                    )
            );
        }

        token.setUsedAt(now);
        userSecurityTokenRepository.saveAndFlush(token);

        user.setEmailVerified(true);
        if (user.getStatus() == AccountStatus.PENDING_VERIFICATION) {
            user.setStatus(AccountStatus.ACTIVE);
        }
        User savedUser = userRepository.saveAndFlush(user);

        VerificationStatus approvalStatus = resolveApprovalStatus(savedUser);
        boolean adminApprovalRequired = (savedUser.getRole() == UserRole.NGO || savedUser.getRole() == UserRole.VOLUNTEER)
                && approvalStatus != VerificationStatus.VERIFIED;

        auditService.recordWithinCurrentTransaction(
                savedUser,
                "AUTH_EMAIL_VERIFIED",
                "USER",
                savedUser.getId(),
                Map.of(
                        "role", savedUser.getRole().name(),
                        "accountStatus", savedUser.getStatus().name(),
                        "adminApprovalRequired", adminApprovalRequired
                ),
                clientIp
        );

        String message = adminApprovalRequired
                ? "Email verified successfully. Your account awaits administrator approval before operational access."
                : "Email verified successfully. You may now sign in.";

        return new VerifyEmailResponse(
                "VERIFIED",
                message,
                savedUser.getStatus(),
                approvalStatus,
                adminApprovalRequired,
                now
        );
    }

    public void resendVerificationEmail(String rawEmail, String clientIp) {
        authRateLimiter.checkResendVerification(clientIp);
        if (rawEmail == null || rawEmail.isBlank()) {
            return;
        }

        String normalizedEmail = rawEmail.trim().toLowerCase(Locale.ROOT);
        String emailHashPrefix = AuditService.hashIdentifierPrefix(normalizedEmail);

        ResendOutcome outcome = transactionTemplate.execute(status ->
                executeResendLocked(normalizedEmail, emailHashPrefix, clientIp)
        );
        if (outcome != null && outcome.skippedAction() != null) {
            auditService.recordIndependentEvent(
                    null,
                    outcome.skippedAction(),
                    outcome.entityType(),
                    outcome.entityId(),
                    Map.of("reason", outcome.reason(), "emailHashPrefix", emailHashPrefix),
                    clientIp
            );
        }
    }

    private ResendOutcome executeResendLocked(String normalizedEmail, String emailHashPrefix, String clientIp) {
        User user = userRepository.findLockedByEmailIgnoreCase(normalizedEmail).orElse(null);
        if (user == null) {
            return new ResendOutcome("AUTH_VERIFICATION_RESEND_IGNORED", "AUTH", null, "UNKNOWN_EMAIL");
        }

        if (user.isEmailVerified()
                || user.getStatus() == AccountStatus.SUSPENDED
                || user.getStatus() == AccountStatus.DEACTIVATED) {
            return new ResendOutcome("AUTH_VERIFICATION_RESEND_IGNORED", "USER", user.getId(), "NOT_ELIGIBLE");
        }

        Instant now = clock.instant();
        AppProperties.RateLimit rateConfig = securityConfig.rateLimit();

        UserSecurityToken latestToken = userSecurityTokenRepository
                .findTopByUserIdAndTokenTypeOrderByCreatedAtDesc(user.getId(), SecurityTokenType.EMAIL_VERIFICATION)
                .orElse(null);
        if (latestToken != null
                && latestToken.getCreatedAt().plusSeconds(rateConfig.resendCooldownSeconds()).isAfter(now)) {
            return new ResendOutcome("AUTH_VERIFICATION_RESEND_THROTTLED", "USER", user.getId(), "COOLDOWN_ACTIVE");
        }

        long hourlyCount = userSecurityTokenRepository.countByUserIdAndTokenTypeAndCreatedAtAfter(
                user.getId(),
                SecurityTokenType.EMAIL_VERIFICATION,
                now.minus(1, ChronoUnit.HOURS)
        );
        if (hourlyCount >= rateConfig.maxResendPerEmailPerHour()) {
            return new ResendOutcome("AUTH_VERIFICATION_RESEND_THROTTLED", "USER", user.getId(), "HOURLY_QUOTA_REACHED");
        }

        long dailyCount = userSecurityTokenRepository.countByUserIdAndTokenTypeAndCreatedAtAfter(
                user.getId(),
                SecurityTokenType.EMAIL_VERIFICATION,
                now.minus(24, ChronoUnit.HOURS)
        );
        if (dailyCount >= rateConfig.maxResendPerEmailPerDay()) {
            return new ResendOutcome("AUTH_VERIFICATION_RESEND_THROTTLED", "USER", user.getId(), "DAILY_QUOTA_REACHED");
        }

        userSecurityTokenRepository.invalidateUnusedTokensForUser(
                user.getId(),
                SecurityTokenType.EMAIL_VERIFICATION,
                now
        );

        SecurityTokenGenerator.IssuedToken issuedToken = securityTokenGenerator.generateVerificationToken();
        Instant expiresAt = now.plus(securityConfig.emailVerificationTokenTtlHours(), ChronoUnit.HOURS);
        userSecurityTokenRepository.saveAndFlush(new UserSecurityToken(
                user,
                issuedToken.tokenHash(),
                SecurityTokenType.EMAIL_VERIFICATION,
                expiresAt
        ));

        String fullName = userProfileRepository.findById(user.getId())
                .map(UserProfile::getFullName)
                .orElse("EquiMeal Member");

        auditService.recordWithinCurrentTransaction(
                user,
                "AUTH_VERIFICATION_RESEND_ACCEPTED",
                "USER",
                user.getId(),
                Map.of("emailHashPrefix", emailHashPrefix),
                clientIp
        );

        eventPublisher.publishEvent(new VerificationEmailRequestedEvent(
                user.getId(),
                user.getEmail(),
                fullName,
                issuedToken.rawToken(),
                clientIp
        ));
        return null;
    }

    @Transactional
    public long cleanupExpiredVerificationTokens(Duration retentionWindow) {
        return userSecurityTokenRepository.deleteByExpiresAtBefore(clock.instant().minus(retentionWindow));
    }

    private VerificationStatus resolveApprovalStatus(User user) {
        UUID userId = user.getId();
        if (user.getRole() == UserRole.NGO) {
            return ngoProfileRepository.findById(userId)
                    .map(NgoProfile::getVerificationStatus)
                    .orElse(VerificationStatus.PENDING);
        }
        if (user.getRole() == UserRole.VOLUNTEER) {
            return volunteerProfileRepository.findById(userId)
                    .map(VolunteerProfile::getVerificationStatus)
                    .orElse(VerificationStatus.PENDING);
        }
        return VerificationStatus.VERIFIED;
    }

    private record ResendOutcome(String skippedAction, String entityType, UUID entityId, String reason) {}

    private static final class PendingVerificationAuditException extends RuntimeException {
        private final String action;
        private final String entityType;
        private final UUID entityId;
        private final String reason;
        private final RuntimeException clientException;

        private PendingVerificationAuditException(
                String action,
                String entityType,
                UUID entityId,
                String reason,
                RuntimeException clientException
        ) {
            super(reason);
            this.action = action;
            this.entityType = entityType;
            this.entityId = entityId;
            this.reason = reason;
            this.clientException = clientException;
        }

        String getAction() {
            return action;
        }

        String getEntityType() {
            return entityType;
        }

        UUID getEntityId() {
            return entityId;
        }

        String getReason() {
            return reason;
        }

        RuntimeException getClientException() {
            return clientException;
        }
    }
}
