package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.dto.LoginFoundationResult;
import com.equimeal.auth.entity.RefreshToken;
import com.equimeal.auth.exception.AccountLifecycleException;
import com.equimeal.auth.exception.TokenInvalidException;
import com.equimeal.auth.exception.TokenReplayDetectedException;
import com.equimeal.auth.repository.RefreshTokenRepository;
import com.equimeal.auth.security.JwtTokenService;
import com.equimeal.auth.security.SecurityTokenGenerator;
import com.equimeal.common.config.AppProperties;
import com.equimeal.user.entity.User;
import com.equimeal.user.repository.UserRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages cryptographically random opaque refresh tokens, atomic rotation with row locking,
 * token-family replay detection, absolute session ceilings, and explicit session revocation.
 */
@Service
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final RefreshTokenPersistenceService refreshTokenPersistenceService;
    private final RefreshTokenRevocationService revocationService;
    private final SecurityTokenGenerator securityTokenGenerator;
    private final JwtTokenService jwtTokenService;
    private final AuditService auditService;
    private final AppProperties.Session sessionConfig;
    private final Clock clock;

    @Autowired
    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            UserRepository userRepository,
            RefreshTokenPersistenceService refreshTokenPersistenceService,
            RefreshTokenRevocationService revocationService,
            SecurityTokenGenerator securityTokenGenerator,
            JwtTokenService jwtTokenService,
            AuditService auditService,
            AppProperties appProperties
    ) {
        this(
                refreshTokenRepository,
                userRepository,
                refreshTokenPersistenceService,
                revocationService,
                securityTokenGenerator,
                jwtTokenService,
                auditService,
                appProperties,
                Clock.systemUTC()
        );
    }

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            UserRepository userRepository,
            RefreshTokenPersistenceService refreshTokenPersistenceService,
            RefreshTokenRevocationService revocationService,
            SecurityTokenGenerator securityTokenGenerator,
            JwtTokenService jwtTokenService,
            AuditService auditService,
            AppProperties appProperties,
            Clock clock
    ) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.userRepository = userRepository;
        this.refreshTokenPersistenceService = refreshTokenPersistenceService;
        this.revocationService = revocationService;
        this.securityTokenGenerator = securityTokenGenerator;
        this.jwtTokenService = jwtTokenService;
        this.auditService = auditService;
        this.sessionConfig = appProperties.security().session();
        this.clock = clock;
    }

    @Transactional
    public IssuedSession issueInitialSession(UUID userId) {
        Instant now = clock.instant();
        User managedUser = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found"));
        managedUser.setLastLoginAt(now);
        managedUser = userRepository.saveAndFlush(managedUser);

        Instant expiresAt = now.plusSeconds(sessionConfig.refreshTokenTtlSeconds());
        UUID tokenFamilyId = UUID.randomUUID();
        SecurityTokenGenerator.IssuedToken issuedRefresh = securityTokenGenerator.generateOpaqueToken();

        RefreshToken entity = new RefreshToken(managedUser, issuedRefresh.tokenHash(), tokenFamilyId, expiresAt);
        refreshTokenRepository.saveAndFlush(entity);

        JwtTokenService.IssuedAccessToken accessToken = jwtTokenService.issueAccessToken(managedUser, tokenFamilyId);
        return new IssuedSession(
                tokenFamilyId,
                accessToken,
                issuedRefresh.rawToken(),
                sessionConfig.refreshTokenTtlSeconds()
        );
    }

    public RotatedSessionResult rotateRefreshToken(String rawRefreshToken, String clientIp) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            auditService.recordIndependentEvent(
                    null,
                    "AUTH_REFRESH_FAILED",
                    "AUTH",
                    null,
                    Map.of("reason", "MISSING_REFRESH_COOKIE"),
                    clientIp
            );
            throw new TokenInvalidException(
                    HttpStatus.UNAUTHORIZED,
                    "REFRESH_TOKEN_MISSING",
                    "Refresh token cookie is required."
            );
        }

        String tokenHash = SecurityTokenGenerator.sha256Hex(rawRefreshToken.trim());
        try {
            return refreshTokenPersistenceService.rotateLocked(tokenHash, clientIp, clock);
        } catch (PendingRefreshFailureException ex) {
            // Executed strictly AFTER rotateLocked has released all database row locks.
            if (ex.getFamilyId() != null) {
                revocationService.revokeFamilyCommitted(
                        ex.getFamilyId(),
                        ex.getUserId(),
                        ex.getAuditAction(),
                        ex.getReason(),
                        clientIp
                );
            } else {
                auditService.recordIndependentEvent(
                        null,
                        ex.getAuditAction(),
                        "AUTH",
                        null,
                        Map.of("reason", ex.getReason()),
                        clientIp
                );
            }
            throw ex.getClientException();
        }
    }

    @Transactional
    public void logoutCurrentSession(String rawRefreshToken, UUID authenticatedFamilyId, UUID actorId, String clientIp) {
        Instant now = clock.instant();
        UUID targetFamily = authenticatedFamilyId;
        UUID resolvedActorId = actorId;

        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            String tokenHash = SecurityTokenGenerator.sha256Hex(rawRefreshToken.trim());
            Optional<RefreshToken> tokenOpt = refreshTokenRepository.findByTokenHash(tokenHash);
            if (tokenOpt.isPresent()) {
                RefreshToken token = tokenOpt.get();
                if (targetFamily == null) {
                    targetFamily = token.getTokenFamilyId();
                }
                if (resolvedActorId == null) {
                    resolvedActorId = token.getUser().getId();
                }
                if (!token.getTokenFamilyId().equals(targetFamily)) {
                    refreshTokenRepository.revokeFamily(token.getTokenFamilyId(), now);
                }
            }
        }

        int revoked = 0;
        if (targetFamily != null) {
            revoked = refreshTokenRepository.revokeFamily(targetFamily, now);
        }

        auditService.recordWithinCurrentTransaction(
                resolvedActorId == null ? null : userRepository.getReferenceById(resolvedActorId),
                "AUTH_LOGOUT",
                "REFRESH_TOKEN_FAMILY",
                targetFamily,
                Map.of("revokedTokens", revoked),
                clientIp
        );
    }

    @Transactional
    public int logoutAllSessions(UUID userId, String clientIp) {
        Instant now = clock.instant();
        int revoked = refreshTokenRepository.revokeAllForUser(userId, now);
        auditService.recordWithinCurrentTransaction(
                userRepository.getReferenceById(userId),
                "AUTH_LOGOUT_ALL",
                "USER",
                userId,
                Map.of("revokedTokens", revoked),
                clientIp
        );
        return revoked;
    }

    @Transactional
    public long cleanupExpiredBeyondRetention(Duration replayRetentionWindow) {
        Instant cutoff = clock.instant().minus(replayRetentionWindow);
        return refreshTokenRepository.deleteByExpiresAtBefore(cutoff);
    }

    public record IssuedSession(
            UUID tokenFamilyId,
            JwtTokenService.IssuedAccessToken accessToken,
            String rawRefreshToken,
            long refreshMaxAgeSeconds
    ) {}

    public record RotatedSessionResult(
            LoginFoundationResult userState,
            JwtTokenService.IssuedAccessToken accessToken,
            String rawRefreshToken,
            long refreshMaxAgeSeconds
    ) {}

    private static final class PendingRefreshFailureException extends RuntimeException {
        private final UUID familyId;
        private final UUID userId;
        private final String auditAction;
        private final String reason;
        private final RuntimeException clientException;

        private PendingRefreshFailureException(
                UUID familyId,
                UUID userId,
                String auditAction,
                String reason,
                RuntimeException clientException
        ) {
            super(reason);
            this.familyId = familyId;
            this.userId = userId;
            this.auditAction = auditAction;
            this.reason = reason;
            this.clientException = clientException;
        }

        UUID getFamilyId() {
            return familyId;
        }

        UUID getUserId() {
            return userId;
        }

        String getAuditAction() {
            return auditAction;
        }

        String getReason() {
            return reason;
        }

        RuntimeException getClientException() {
            return clientException;
        }
    }

    @Service
    public static class RefreshTokenPersistenceService {

        private final RefreshTokenRepository refreshTokenRepository;
        private final AccountLifecyclePolicy accountLifecyclePolicy;
        private final SecurityTokenGenerator securityTokenGenerator;
        private final JwtTokenService jwtTokenService;
        private final AuditService auditService;
        private final AppProperties.Session sessionConfig;

        public RefreshTokenPersistenceService(
                RefreshTokenRepository refreshTokenRepository,
                AccountLifecyclePolicy accountLifecyclePolicy,
                SecurityTokenGenerator securityTokenGenerator,
                JwtTokenService jwtTokenService,
                AuditService auditService,
                AppProperties appProperties
        ) {
            this.refreshTokenRepository = refreshTokenRepository;
            this.accountLifecyclePolicy = accountLifecyclePolicy;
            this.securityTokenGenerator = securityTokenGenerator;
            this.jwtTokenService = jwtTokenService;
            this.auditService = auditService;
            this.sessionConfig = appProperties.security().session();
        }

        @Transactional
        public RotatedSessionResult rotateLocked(String tokenHash, String clientIp, Clock clock) {
            RefreshToken current = refreshTokenRepository.findLockedByTokenHash(tokenHash).orElse(null);
            if (current == null) {
                throw new PendingRefreshFailureException(
                        null,
                        null,
                        "AUTH_REFRESH_FAILED",
                        "UNKNOWN_REFRESH_TOKEN",
                        new TokenInvalidException(
                                HttpStatus.UNAUTHORIZED,
                                "INVALID_REFRESH_TOKEN",
                                "Refresh token is invalid."
                        )
                );
            }

            User user = current.getUser();
            UUID familyId = current.getTokenFamilyId();
            Instant now = clock.instant();

            if (current.getRevokedAt() != null) {
                boolean wasReplaced = current.getReplacedByToken() != null;
                throw new PendingRefreshFailureException(
                        familyId,
                        user.getId(),
                        wasReplaced ? "AUTH_REFRESH_REPLAY_DETECTED" : "AUTH_REFRESH_REVOKED_PRESENTED",
                        wasReplaced ? "ROTATED_TOKEN_REUSED" : "REVOKED_TOKEN_REUSED",
                        new TokenReplayDetectedException()
                );
            }

            if (!current.getExpiresAt().isAfter(now)) {
                throw new PendingRefreshFailureException(
                        familyId,
                        user.getId(),
                        "AUTH_REFRESH_FAILED",
                        "REFRESH_TOKEN_EXPIRED",
                        new TokenInvalidException(
                                HttpStatus.UNAUTHORIZED,
                                "REFRESH_TOKEN_EXPIRED",
                                "Refresh session has expired. Please sign in again."
                        )
                );
            }

            Instant familyOrigin = refreshTokenRepository.findFamilyOriginCreatedAt(familyId)
                    .orElse(current.getCreatedAt());
            Instant absoluteCeiling = familyOrigin.plusSeconds(sessionConfig.absoluteSessionLifetimeSeconds());
            if (!absoluteCeiling.isAfter(now)) {
                throw new PendingRefreshFailureException(
                        familyId,
                        user.getId(),
                        "AUTH_REFRESH_FAILED",
                        "ABSOLUTE_SESSION_EXPIRED",
                        new TokenInvalidException(
                                HttpStatus.UNAUTHORIZED,
                                "SESSION_ABSOLUTE_EXPIRED",
                                "Maximum session lifetime reached. Please sign in again."
                        )
                );
            }

            LoginFoundationResult lifecycleState;
            try {
                lifecycleState = accountLifecyclePolicy.evaluateForLogin(user);
            } catch (AccountLifecycleException ex) {
                throw new PendingRefreshFailureException(
                        familyId,
                        user.getId(),
                        "AUTH_REFRESH_DENIED",
                        ex.getCode(),
                        ex
                );
            }

            Instant candidateExpiry = now.plusSeconds(sessionConfig.refreshTokenTtlSeconds());
            Instant nextExpiresAt = candidateExpiry.isBefore(absoluteCeiling) ? candidateExpiry : absoluteCeiling;
            long remainingSeconds = Math.max(1L, Duration.between(now, nextExpiresAt).getSeconds());

            SecurityTokenGenerator.IssuedToken replacementIssued = securityTokenGenerator.generateOpaqueToken();
            RefreshToken replacement = new RefreshToken(user, replacementIssued.tokenHash(), familyId, nextExpiresAt);
            replacement = refreshTokenRepository.saveAndFlush(replacement);

            current.setRevokedAt(now);
            current.setReplacedByToken(replacement);
            refreshTokenRepository.saveAndFlush(current);

            JwtTokenService.IssuedAccessToken nextAccessToken = jwtTokenService.issueAccessToken(user, familyId);
            auditService.recordWithinCurrentTransaction(
                    user,
                    "AUTH_TOKEN_REFRESHED",
                    "REFRESH_TOKEN_FAMILY",
                    familyId,
                    Map.of("role", user.getRole().name()),
                    clientIp
            );

            return new RotatedSessionResult(
                    lifecycleState,
                    nextAccessToken,
                    replacementIssued.rawToken(),
                    remainingSeconds
            );
        }
    }
}
