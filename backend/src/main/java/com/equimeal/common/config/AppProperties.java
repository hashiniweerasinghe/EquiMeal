package com.equimeal.common.config;

import java.util.List;
import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Strongly-typed application configuration properties bound from {@code app.*}.
 */
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String name,
        String tagline,
        String phase,
        Cors cors,
        Security security,
        Email email
) {
    public AppProperties {
        cors = cors == null ? new Cors(List.of("http://localhost:3000")) : cors;
        security = security == null ? Security.defaults() : security;
        email = email == null ? Email.defaults() : email;
    }

    public static AppProperties of(String name, String tagline, String phase, Cors cors, Security security) {
        return new AppProperties(name, tagline, phase, cors, security, Email.defaults());
    }

    public record Cors(List<String> allowedOrigins) {
        public Cors {
            allowedOrigins = allowedOrigins == null ? List.of("http://localhost:3000") : List.copyOf(allowedOrigins);
        }
    }

    public record Security(
            boolean exposeSwagger,
            String frontendBaseUrl,
            Jwt jwt,
            Session session,
            Csrf csrf,
            Argon2 argon2,
            RateLimit rateLimit,
            long emailVerificationTokenTtlHours,
            long passwordResetTokenTtlMinutes
    ) {
        public Security {
            frontendBaseUrl = (frontendBaseUrl == null || frontendBaseUrl.isBlank())
                    ? "http://localhost:3000"
                    : frontendBaseUrl.trim().replaceAll("/+$", "");
            jwt = jwt == null ? Jwt.defaults() : jwt;
            session = session == null ? Session.defaults() : session;
            csrf = csrf == null ? Csrf.defaults() : csrf;
            argon2 = argon2 == null ? Argon2.defaults() : argon2;
            rateLimit = rateLimit == null ? RateLimit.defaults() : rateLimit;
            emailVerificationTokenTtlHours = clampLong(emailVerificationTokenTtlHours, 24L, 1L, 168L);
            passwordResetTokenTtlMinutes = clampLong(passwordResetTokenTtlMinutes, 30L, 5L, 120L);
        }

        public static Security defaults() {
            return new Security(
                    false,
                    "http://localhost:3000",
                    Jwt.defaults(),
                    Session.defaults(),
                    Csrf.defaults(),
                    Argon2.defaults(),
                    RateLimit.defaults(),
                    24L,
                    30L
            );
        }

        public static Security withExposeSwagger(boolean exposeSwagger) {
            return new Security(
                    exposeSwagger,
                    "http://localhost:3000",
                    Jwt.defaults(),
                    Session.defaults(),
                    Csrf.defaults(),
                    Argon2.defaults(),
                    RateLimit.defaults(),
                    24L,
                    30L
            );
        }

        public static Security withRateLimit(RateLimit rateLimit) {
            return new Security(
                    false,
                    "http://localhost:3000",
                    Jwt.defaults(),
                    Session.defaults(),
                    Csrf.defaults(),
                    Argon2.defaults(),
                    rateLimit,
                    24L,
                    30L
            );
        }
    }

    public record Jwt(
            String issuer,
            String audience,
            String keyId,
            String privateKeyPem,
            String publicKeyPem,
            String privateKeyLocation,
            String publicKeyLocation,
            Map<String, String> additionalPublicKeys,
            boolean allowEphemeralDevKey,
            long accessTokenTtlSeconds,
            long clockSkewSeconds
    ) {
        public Jwt {
            issuer = (issuer == null || issuer.isBlank()) ? "https://api.equimeal.lk" : issuer.trim();
            audience = (audience == null || audience.isBlank()) ? "equimeal-api" : audience.trim();
            keyId = (keyId == null || keyId.isBlank()) ? "equimeal-rs256-v1" : keyId.trim();
            additionalPublicKeys = additionalPublicKeys == null ? Map.of() : Map.copyOf(additionalPublicKeys);
            accessTokenTtlSeconds = clampLong(accessTokenTtlSeconds, 900L, 60L, 3600L);
            clockSkewSeconds = clampLong(clockSkewSeconds, 30L, 0L, 120L);
        }

        public static Jwt defaults() {
            return new Jwt(
                    "https://api.equimeal.lk",
                    "equimeal-api",
                    "equimeal-rs256-v1",
                    "",
                    "",
                    "",
                    "",
                    Map.of(),
                    true,
                    900L,
                    30L
            );
        }
    }

    public record Session(
            long refreshTokenTtlSeconds,
            long absoluteSessionLifetimeSeconds,
            String cookieName,
            boolean cookieSecure,
            String cookieSameSite,
            String cookiePath
    ) {
        public Session {
            refreshTokenTtlSeconds = clampLong(refreshTokenTtlSeconds, 604800L, 300L, 2592000L);
            absoluteSessionLifetimeSeconds = clampLong(
                    absoluteSessionLifetimeSeconds,
                    2592000L,
                    refreshTokenTtlSeconds,
                    7776000L
            );
            cookieName = (cookieName == null || cookieName.isBlank()) ? "equimeal_rt" : cookieName.trim();
            cookieSameSite = (cookieSameSite == null || cookieSameSite.isBlank()) ? "Lax" : cookieSameSite.trim();
            cookiePath = (cookiePath == null || cookiePath.isBlank()) ? "/api/v1/auth" : cookiePath.trim();
        }

        public static Session defaults() {
            return new Session(604800L, 2592000L, "equimeal_rt", true, "Lax", "/api/v1/auth");
        }
    }

    public record Csrf(
            String cookieName,
            String headerName,
            boolean cookieSecure,
            String cookieSameSite
    ) {
        public Csrf {
            cookieName = (cookieName == null || cookieName.isBlank()) ? "XSRF-TOKEN" : cookieName.trim();
            headerName = (headerName == null || headerName.isBlank()) ? "X-XSRF-TOKEN" : headerName.trim();
            cookieSameSite = (cookieSameSite == null || cookieSameSite.isBlank()) ? "Lax" : cookieSameSite.trim();
        }

        public static Csrf defaults() {
            return new Csrf("XSRF-TOKEN", "X-XSRF-TOKEN", true, "Lax");
        }
    }

    public record Argon2(
            int saltLength,
            int hashLength,
            int parallelism,
            int memoryKb,
            int iterations,
            int maxConcurrentOperations
    ) {
        public Argon2 {
            saltLength = saltLength <= 0 ? 16 : saltLength;
            hashLength = hashLength <= 0 ? 32 : hashLength;
            parallelism = parallelism <= 0 ? 1 : parallelism;
            memoryKb = memoryKb <= 0 ? 19456 : memoryKb;
            iterations = iterations <= 0 ? 2 : iterations;
            maxConcurrentOperations = maxConcurrentOperations <= 0 ? 16 : maxConcurrentOperations;
        }

        public static Argon2 defaults() {
            return new Argon2(16, 32, 1, 19456, 2, 16);
        }
    }

    public record RateLimit(
            boolean enabled,
            int windowSeconds,
            int maxRegisterAttemptsPerIp,
            int maxRegisterAttemptsPerEmail,
            int maxLoginAttemptsPerIp,
            int maxLoginAttemptsPerEmail,
            int maxRefreshAttemptsPerIp,
            int maxVerifyAttemptsPerIp,
            int maxResendAttemptsPerIp,
            long resendCooldownSeconds,
            int maxResendPerEmailPerHour,
            int maxResendPerEmailPerDay,
            int maxForgotPasswordAttemptsPerIp,
            int maxResetPasswordAttemptsPerIp,
            long forgotPasswordCooldownSeconds,
            int maxForgotPasswordPerEmailPerHour,
            int maxForgotPasswordPerEmailPerDay,
            int maxTrackedBuckets,
            boolean trustProxyHeaders
    ) {
        public RateLimit {
            windowSeconds = windowSeconds <= 0 ? 900 : windowSeconds;
            maxRegisterAttemptsPerIp = maxRegisterAttemptsPerIp <= 0 ? 10 : maxRegisterAttemptsPerIp;
            maxRegisterAttemptsPerEmail = maxRegisterAttemptsPerEmail <= 0 ? 5 : maxRegisterAttemptsPerEmail;
            maxLoginAttemptsPerIp = maxLoginAttemptsPerIp <= 0 ? 20 : maxLoginAttemptsPerIp;
            maxLoginAttemptsPerEmail = maxLoginAttemptsPerEmail <= 0 ? 7 : maxLoginAttemptsPerEmail;
            maxRefreshAttemptsPerIp = maxRefreshAttemptsPerIp <= 0 ? 30 : maxRefreshAttemptsPerIp;
            maxVerifyAttemptsPerIp = maxVerifyAttemptsPerIp <= 0 ? 15 : maxVerifyAttemptsPerIp;
            maxResendAttemptsPerIp = maxResendAttemptsPerIp <= 0 ? 10 : maxResendAttemptsPerIp;
            resendCooldownSeconds = resendCooldownSeconds <= 0 ? 60L : resendCooldownSeconds;
            maxResendPerEmailPerHour = maxResendPerEmailPerHour <= 0 ? 3 : maxResendPerEmailPerHour;
            maxResendPerEmailPerDay = maxResendPerEmailPerDay <= 0 ? 6 : maxResendPerEmailPerDay;
            maxForgotPasswordAttemptsPerIp = maxForgotPasswordAttemptsPerIp <= 0 ? 10 : maxForgotPasswordAttemptsPerIp;
            maxResetPasswordAttemptsPerIp = maxResetPasswordAttemptsPerIp <= 0 ? 15 : maxResetPasswordAttemptsPerIp;
            forgotPasswordCooldownSeconds = forgotPasswordCooldownSeconds <= 0 ? 60L : forgotPasswordCooldownSeconds;
            maxForgotPasswordPerEmailPerHour = maxForgotPasswordPerEmailPerHour <= 0 ? 3 : maxForgotPasswordPerEmailPerHour;
            maxForgotPasswordPerEmailPerDay = maxForgotPasswordPerEmailPerDay <= 0 ? 5 : maxForgotPasswordPerEmailPerDay;
            maxTrackedBuckets = maxTrackedBuckets <= 0 ? 10000 : maxTrackedBuckets;
        }

        public static RateLimit defaults() {
            return new RateLimit(true, 900, 10, 5, 20, 7, 30, 15, 10, 60L, 3, 6, 10, 15, 60L, 3, 5, 10000, false);
        }

        public static RateLimit forRegistrationTests(
                int windowSeconds,
                int maxRegisterPerIp,
                int maxRegisterPerEmail,
                int maxBuckets,
                boolean trustProxyHeaders
        ) {
            return new RateLimit(
                    true,
                    windowSeconds,
                    maxRegisterPerIp,
                    maxRegisterPerEmail,
                    20,
                    7,
                    30,
                    15,
                    10,
                    60L,
                    3,
                    6,
                    10,
                    15,
                    60L,
                    3,
                    5,
                    maxBuckets,
                    trustProxyHeaders
            );
        }
    }

    public record Email(
            String provider,
            String fromAddress,
            String fromName,
            Resend resend
    ) {
        public Email {
            provider = (provider == null || provider.isBlank()) ? "noop" : provider.trim().toLowerCase();
            fromAddress = (fromAddress == null || fromAddress.isBlank()) ? "no-reply@equimeal.lk" : fromAddress.trim();
            fromName = (fromName == null || fromName.isBlank()) ? "EquiMeal" : fromName.trim();
            resend = resend == null ? Resend.defaults() : resend;
        }

        public static Email defaults() {
            return new Email("noop", "no-reply@equimeal.lk", "EquiMeal", Resend.defaults());
        }

        public record Resend(String apiKey, String baseUrl, int timeoutMs) {
            public Resend {
                baseUrl = (baseUrl == null || baseUrl.isBlank())
                        ? "https://api.resend.com"
                        : baseUrl.trim().replaceAll("/+$", "");
                timeoutMs = timeoutMs <= 0 ? 5000 : timeoutMs;
            }

            public static Resend defaults() {
                return new Resend("", "https://api.resend.com", 5000);
            }
        }
    }

    private static long clampLong(long value, long fallback, long min, long max) {
        if (value <= 0) {
            return fallback;
        }
        return Math.min(max, Math.max(min, value));
    }
}
