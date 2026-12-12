package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.dto.ResetPasswordResponse;
import com.equimeal.auth.entity.UserSecurityToken;
import com.equimeal.auth.exception.AccountLifecycleException;
import com.equimeal.auth.exception.TokenInvalidException;
import com.equimeal.auth.repository.RefreshTokenRepository;
import com.equimeal.auth.repository.UserSecurityTokenRepository;
import com.equimeal.auth.security.Argon2ConcurrencyGuard;
import com.equimeal.auth.security.AuthRateLimiter;
import com.equimeal.auth.security.PasswordPolicyValidator;
import com.equimeal.auth.security.SecurityTokenGenerator;
import com.equimeal.common.config.AppProperties;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.SecurityTokenType;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.UserProfile;
import com.equimeal.user.repository.UserProfileRepository;
import com.equimeal.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Implements enumeration-resistant password reset requests, atomic single-use reset consumption,
 * Argon2id rehashing, and full revocation of all active sessions upon password change.
 */
@Service
public class PasswordResetService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final UserSecurityTokenRepository userSecurityTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final SecurityTokenGenerator securityTokenGenerator;
    private final PasswordPolicyValidator passwordPolicyValidator;
    private final PasswordEncoder passwordEncoder;
    private final Argon2ConcurrencyGuard argon2ConcurrencyGuard;
    private final AuthRateLimiter authRateLimiter;
    private final AuditService auditService;
    private final ApplicationEventPublisher eventPublisher;
    private final TransactionTemplate transactionTemplate;
    private final AppProperties.Security securityConfig;
    private final Clock clock;

    @Autowired
    public PasswordResetService(
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            UserSecurityTokenRepository userSecurityTokenRepository,
            RefreshTokenRepository refreshTokenRepository,
            SecurityTokenGenerator securityTokenGenerator,
            PasswordPolicyValidator passwordPolicyValidator,
            PasswordEncoder passwordEncoder,
            Argon2ConcurrencyGuard argon2ConcurrencyGuard,
            AuthRateLimiter authRateLimiter,
            AuditService auditService,
            ApplicationEventPublisher eventPublisher,
            TransactionTemplate transactionTemplate,
            AppProperties appProperties
    ) {
        this(
                userRepository,
                userProfileRepository,
                userSecurityTokenRepository,
                refreshTokenRepository,
                securityTokenGenerator,
                passwordPolicyValidator,
                passwordEncoder,
                argon2ConcurrencyGuard,
                authRateLimiter,
                auditService,
                eventPublisher,
                transactionTemplate,
                appProperties,
                Clock.systemUTC()
        );
    }

    public PasswordResetService(
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            UserSecurityTokenRepository userSecurityTokenRepository,
            RefreshTokenRepository refreshTokenRepository,
            SecurityTokenGenerator securityTokenGenerator,
            PasswordPolicyValidator passwordPolicyValidator,
            PasswordEncoder passwordEncoder,
            Argon2ConcurrencyGuard argon2ConcurrencyGuard,
            AuthRateLimiter authRateLimiter,
            AuditService auditService,
            ApplicationEventPublisher eventPublisher,
            TransactionTemplate transactionTemplate,
            AppProperties appProperties,
            Clock clock
    ) {
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.userSecurityTokenRepository = userSecurityTokenRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.securityTokenGenerator = securityTokenGenerator;
        this.passwordPolicyValidator = passwordPolicyValidator;
        this.passwordEncoder = passwordEncoder;
        this.argon2ConcurrencyGuard = argon2ConcurrencyGuard;
        this.authRateLimiter = authRateLimiter;
        this.auditService = auditService;
        this.eventPublisher = eventPublisher;
        this.transactionTemplate = transactionTemplate;
        this.securityConfig = appProperties.security();
        this.clock = clock;
    }

    public void requestPasswordReset(String rawEmail, String clientIp) {
        authRateLimiter.checkForgotPassword(clientIp);
        if (rawEmail == null || rawEmail.isBlank()) {
            return;
        }

        String normalizedEmail = rawEmail.trim().toLowerCase(Locale.ROOT);
        String emailHashPrefix = AuditService.hashIdentifierPrefix(normalizedEmail);

        ForgotOutcome outcome = transactionTemplate.execute(status ->
                executeForgotLocked(normalizedEmail, emailHashPrefix, clientIp)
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

    private ForgotOutcome executeForgotLocked(String normalizedEmail, String emailHashPrefix, String clientIp) {
        User user = userRepository.findLockedByEmailIgnoreCase(normalizedEmail).orElse(null);
        if (user == null) {
            return new ForgotOutcome("AUTH_PASSWORD_RESET_IGNORED", "AUTH", null, "UNKNOWN_EMAIL");
        }

        // Prevent password reset from acting as an account-activation or restriction bypass vector.
        if (!user.isEmailVerified() || user.getStatus() != AccountStatus.ACTIVE) {
            return new ForgotOutcome("AUTH_PASSWORD_RESET_IGNORED", "USER", user.getId(), "NOT_ELIGIBLE");
        }

        Instant now = clock.instant();
        AppProperties.RateLimit rateConfig = securityConfig.rateLimit();

        UserSecurityToken latestReset = userSecurityTokenRepository
                .findTopByUserIdAndTokenTypeOrderByCreatedAtDesc(user.getId(), SecurityTokenType.PASSWORD_RESET)
                .orElse(null);
        if (latestReset != null
                && latestReset.getCreatedAt().plusSeconds(rateConfig.forgotPasswordCooldownSeconds()).isAfter(now)) {
            return new ForgotOutcome("AUTH_PASSWORD_RESET_THROTTLED", "USER", user.getId(), "COOLDOWN_ACTIVE");
        }

        long hourlyCount = userSecurityTokenRepository.countByUserIdAndTokenTypeAndCreatedAtAfter(
                user.getId(),
                SecurityTokenType.PASSWORD_RESET,
                now.minus(1, ChronoUnit.HOURS)
        );
        if (hourlyCount >= rateConfig.maxForgotPasswordPerEmailPerHour()) {
            return new ForgotOutcome("AUTH_PASSWORD_RESET_THROTTLED", "USER", user.getId(), "HOURLY_QUOTA_REACHED");
        }

        long dailyCount = userSecurityTokenRepository.countByUserIdAndTokenTypeAndCreatedAtAfter(
                user.getId(),
                SecurityTokenType.PASSWORD_RESET,
                now.minus(24, ChronoUnit.HOURS)
        );
        if (dailyCount >= rateConfig.maxForgotPasswordPerEmailPerDay()) {
            return new ForgotOutcome("AUTH_PASSWORD_RESET_THROTTLED", "USER", user.getId(), "DAILY_QUOTA_REACHED");
        }

        userSecurityTokenRepository.invalidateUnusedTokensForUser(
                user.getId(),
                SecurityTokenType.PASSWORD_RESET,
                now
        );

        SecurityTokenGenerator.IssuedToken issuedToken = securityTokenGenerator.generateOpaqueToken();
        Instant expiresAt = now.plus(securityConfig.passwordResetTokenTtlMinutes(), ChronoUnit.MINUTES);
        userSecurityTokenRepository.saveAndFlush(new UserSecurityToken(
                user,
                issuedToken.tokenHash(),
                SecurityTokenType.PASSWORD_RESET,
                expiresAt
        ));

        String fullName = userProfileRepository.findById(user.getId())
                .map(UserProfile::getFullName)
                .orElse("EquiMeal Member");

        auditService.recordWithinCurrentTransaction(
                user,
                "AUTH_PASSWORD_RESET_REQUESTED",
                "USER",
                user.getId(),
                Map.of("emailHashPrefix", emailHashPrefix),
                clientIp
        );

        eventPublisher.publishEvent(new PasswordResetEmailRequestedEvent(
                user.getId(),
                user.getEmail(),
                fullName,
                issuedToken.rawToken(),
                clientIp
        ));
        return null;
    }

    public ResetPasswordResponse resetPassword(String rawToken, String newPassword, String clientIp) {
        authRateLimiter.checkResetPassword(clientIp);
        if (rawToken == null || rawToken.isBlank()) {
            throw new TokenInvalidException(
                    HttpStatus.BAD_REQUEST,
                    "RESET_TOKEN_INVALID",
                    "Password reset token is invalid."
            );
        }

        String tokenHash = SecurityTokenGenerator.sha256Hex(rawToken.trim());
        try {
            return transactionTemplate.execute(status -> executeResetLocked(tokenHash, newPassword, clientIp));
        } catch (PendingResetAuditException ex) {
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

    private ResetPasswordResponse executeResetLocked(String tokenHash, String newPassword, String clientIp) {
        UserSecurityToken token = userSecurityTokenRepository
                .findLockedByTokenHashAndTokenType(tokenHash, SecurityTokenType.PASSWORD_RESET)
                .orElse(null);

        if (token == null) {
            throw new PendingResetAuditException(
                    "AUTH_PASSWORD_RESET_FAILED",
                    "SECURITY_TOKEN",
                    null,
                    "UNKNOWN_TOKEN",
                    new TokenInvalidException(
                            HttpStatus.BAD_REQUEST,
                            "RESET_TOKEN_INVALID",
                            "Password reset link is invalid."
                    )
            );
        }

        Instant now = clock.instant();
        User user = token.getUser();

        if (token.getUsedAt() != null) {
            throw new PendingResetAuditException(
                    "AUTH_PASSWORD_RESET_FAILED",
                    "USER",
                    user.getId(),
                    "TOKEN_ALREADY_USED",
                    new TokenInvalidException(
                            HttpStatus.BAD_REQUEST,
                            "RESET_TOKEN_USED",
                            "Password reset link has already been used."
                    )
            );
        }

        if (!token.getExpiresAt().isAfter(now)) {
            throw new PendingResetAuditException(
                    "AUTH_PASSWORD_RESET_FAILED",
                    "USER",
                    user.getId(),
                    "TOKEN_EXPIRED",
                    new TokenInvalidException(
                            HttpStatus.BAD_REQUEST,
                            "RESET_TOKEN_EXPIRED",
                            "Password reset link has expired. Please request a new link."
                    )
            );
        }

        if (!user.isEmailVerified() || user.getStatus() != AccountStatus.ACTIVE) {
            throw new PendingResetAuditException(
                    "AUTH_PASSWORD_RESET_DENIED",
                    "USER",
                    user.getId(),
                    user.isEmailVerified() ? user.getStatus().name() : "EMAIL_NOT_VERIFIED",
                    new AccountLifecycleException(
                            HttpStatus.FORBIDDEN,
                            "ACCOUNT_RESTRICTED",
                            "Password reset is not available for this account state."
                    )
            );
        }

        String fullName = userProfileRepository.findById(user.getId())
                .map(UserProfile::getFullName)
                .orElse("EquiMeal Member");
        passwordPolicyValidator.validateContextualStrength(newPassword, user.getEmail(), fullName);

        String encodedNewPassword = argon2ConcurrencyGuard.execute(() -> passwordEncoder.encode(newPassword));
        token.setUsedAt(now);
        userSecurityTokenRepository.saveAndFlush(token);

        userSecurityTokenRepository.invalidateUnusedTokensForUser(
                user.getId(),
                SecurityTokenType.PASSWORD_RESET,
                now
        );

        user.setPasswordHash(encodedNewPassword);
        User savedUser = userRepository.saveAndFlush(user);

        int revokedSessions = refreshTokenRepository.revokeAllForUser(savedUser.getId(), now);

        auditService.recordWithinCurrentTransaction(
                savedUser,
                "AUTH_PASSWORD_RESET_COMPLETED",
                "USER",
                savedUser.getId(),
                Map.of("revokedSessions", revokedSessions),
                clientIp
        );

        eventPublisher.publishEvent(new PasswordChangedNotificationEvent(
                savedUser.getId(),
                savedUser.getEmail(),
                fullName,
                clientIp
        ));

        return new ResetPasswordResponse(
                "PASSWORD_RESET",
                "Your password has been updated and active sessions have been signed out. Please sign in with your new password.",
                now
        );
    }

    private record ForgotOutcome(String skippedAction, String entityType, UUID entityId, String reason) {}

    private static final class PendingResetAuditException extends RuntimeException {
        private final String action;
        private final String entityType;
        private final UUID entityId;
        private final String reason;
        private final RuntimeException clientException;

        private PendingResetAuditException(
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
