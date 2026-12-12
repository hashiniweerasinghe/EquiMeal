package com.equimeal.auth.security;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.exception.RateLimitExceededException;
import com.equimeal.common.config.AppProperties;
import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Shared thread-safe bounded rate limiter for authentication endpoints.
 * Limits per-IP and per-account abuse without unbounded memory growth or audit-log flooding.
 */
@Component
public class AuthRateLimiter {

    public enum Scope {
        REGISTER("AUTH_REGISTER_RATE_LIMITED", "Too many registration attempts. Please try again later."),
        LOGIN("AUTH_LOGIN_RATE_LIMITED", "Too many sign-in attempts. Please try again later."),
        REFRESH("AUTH_REFRESH_RATE_LIMITED", "Too many token refresh attempts. Please try again later."),
        VERIFY_EMAIL("AUTH_VERIFY_EMAIL_RATE_LIMITED", "Too many verification attempts. Please try again later."),
        RESEND_VERIFICATION("AUTH_RESEND_RATE_LIMITED", "Too many verification email requests. Please try again later."),
        FORGOT_PASSWORD("AUTH_FORGOT_PASSWORD_RATE_LIMITED", "Too many password reset requests. Please try again later."),
        RESET_PASSWORD("AUTH_RESET_PASSWORD_RATE_LIMITED", "Too many password reset attempts. Please try again later.");

        private final String auditAction;
        private final String errorMessage;

        Scope(String auditAction, String errorMessage) {
            this.auditAction = auditAction;
            this.errorMessage = errorMessage;
        }

        public String getAuditAction() {
            return auditAction;
        }

        public String getErrorMessage() {
            return errorMessage;
        }
    }

    private final AppProperties.RateLimit config;
    private final AuditService auditService;
    private final Clock clock;
    private final ConcurrentHashMap<String, WindowState> buckets = new ConcurrentHashMap<>();

    @Autowired
    public AuthRateLimiter(AppProperties appProperties, AuditService auditService) {
        this(appProperties, auditService, Clock.systemUTC());
    }

    public AuthRateLimiter(AppProperties appProperties, AuditService auditService, Clock clock) {
        this.config = appProperties.security().rateLimit();
        this.auditService = auditService;
        this.clock = clock;
    }

    public void checkRegister(String clientIp, String normalizedEmail) {
        enforce(
                Scope.REGISTER,
                clientIp,
                normalizedEmail,
                config.maxRegisterAttemptsPerIp(),
                config.maxRegisterAttemptsPerEmail(),
                config.windowSeconds()
        );
    }

    public void checkLogin(String clientIp, String normalizedEmail) {
        enforce(
                Scope.LOGIN,
                clientIp,
                normalizedEmail,
                config.maxLoginAttemptsPerIp(),
                config.maxLoginAttemptsPerEmail(),
                config.windowSeconds()
        );
    }

    public void checkRefresh(String clientIp) {
        enforce(Scope.REFRESH, clientIp, null, config.maxRefreshAttemptsPerIp(), 0, 300);
    }

    public void checkVerifyEmail(String clientIp) {
        enforce(Scope.VERIFY_EMAIL, clientIp, null, config.maxVerifyAttemptsPerIp(), 0, config.windowSeconds());
    }

    public void checkResendVerification(String clientIp) {
        enforce(
                Scope.RESEND_VERIFICATION,
                clientIp,
                null,
                config.maxResendAttemptsPerIp(),
                0,
                3600
        );
    }

    public void checkForgotPassword(String clientIp) {
        enforce(
                Scope.FORGOT_PASSWORD,
                clientIp,
                null,
                config.maxForgotPasswordAttemptsPerIp(),
                0,
                3600
        );
    }

    public void checkResetPassword(String clientIp) {
        enforce(
                Scope.RESET_PASSWORD,
                clientIp,
                null,
                config.maxResetPasswordAttemptsPerIp(),
                0,
                config.windowSeconds()
        );
    }

    private void enforce(
            Scope scope,
            String clientIp,
            String normalizedEmail,
            int maxPerIp,
            int maxPerEmail,
            int windowSeconds
    ) {
        if (!config.enabled()) {
            return;
        }

        Instant now = clock.instant();
        pruneOrEvictNearestExpiry(now);

        String safeIp = (clientIp == null || clientIp.isBlank()) ? "unknown" : clientIp;
        String ipKey = scope.name() + ":ip:" + safeIp;
        ConsumeResult ipResult = tryConsume(ipKey, maxPerIp, windowSeconds, now);
        if (ipResult.exceeded()) {
            if (ipResult.shouldAudit()) {
                recordRateLimitAudit(scope, safeIp, normalizedEmail, "IP_LIMIT_EXCEEDED");
            }
            throw new RateLimitExceededException(ipResult.retryAfterSeconds(), scope.getErrorMessage());
        }

        if (normalizedEmail != null && !normalizedEmail.isBlank() && maxPerEmail > 0) {
            String emailHash = AuditService.hashIdentifierPrefix(normalizedEmail);
            String emailKey = scope.name() + ":email:" + emailHash;
            ConsumeResult emailResult = tryConsume(emailKey, maxPerEmail, windowSeconds, now);
            if (emailResult.exceeded()) {
                if (emailResult.shouldAudit()) {
                    recordRateLimitAudit(scope, safeIp, normalizedEmail, "EMAIL_LIMIT_EXCEEDED");
                }
                throw new RateLimitExceededException(emailResult.retryAfterSeconds(), scope.getErrorMessage());
            }
        }
    }

    private ConsumeResult tryConsume(String key, int maxAttempts, int windowSeconds, Instant now) {
        WindowState state = buckets.compute(key, (k, existing) -> {
            if (existing == null || !existing.windowEndsAt().isAfter(now)) {
                return new WindowState(now.plusSeconds(windowSeconds), new AtomicInteger(1), new AtomicBoolean(false));
            }
            existing.count().incrementAndGet();
            return existing;
        });

        if (state.count().get() > maxAttempts) {
            long remaining = Math.max(1L, state.windowEndsAt().getEpochSecond() - now.getEpochSecond());
            boolean firstAuditInWindow = state.auditLogged().compareAndSet(false, true);
            return new ConsumeResult(true, remaining, firstAuditInWindow);
        }
        return new ConsumeResult(false, 0L, false);
    }

    private void pruneOrEvictNearestExpiry(Instant now) {
        if (buckets.size() < config.maxTrackedBuckets()) {
            return;
        }
        buckets.entrySet().removeIf(entry -> !entry.getValue().windowEndsAt().isAfter(now));
        if (buckets.size() >= config.maxTrackedBuckets()) {
            int removeCount = Math.max(1, config.maxTrackedBuckets() / 10);
            buckets.entrySet().stream()
                    .sorted(Comparator.comparing(e -> e.getValue().windowEndsAt()))
                    .limit(removeCount)
                    .map(Map.Entry::getKey)
                    .toList()
                    .forEach(buckets::remove);
        }
    }

    private void recordRateLimitAudit(Scope scope, String clientIp, String normalizedEmail, String reason) {
        String emailHash = (normalizedEmail == null || normalizedEmail.isBlank())
                ? "none"
                : AuditService.hashIdentifierPrefix(normalizedEmail);
        auditService.recordIndependentEvent(
                null,
                scope.getAuditAction(),
                "AUTH",
                null,
                Map.of("reason", reason, "emailHashPrefix", emailHash),
                clientIp
        );
    }

    private record ConsumeResult(boolean exceeded, long retryAfterSeconds, boolean shouldAudit) {}

    private record WindowState(Instant windowEndsAt, AtomicInteger count, AtomicBoolean auditLogged) {}
}
