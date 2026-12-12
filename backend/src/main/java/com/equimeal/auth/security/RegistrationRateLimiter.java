package com.equimeal.auth.security;

import com.equimeal.audit.service.AuditService;
import com.equimeal.common.config.AppProperties;
import java.time.Clock;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Backwards-compatible registration rate-limit facade backed by {@link AuthRateLimiter}.
 */
@Component
public class RegistrationRateLimiter {

    private final AuthRateLimiter authRateLimiter;

    @Autowired
    public RegistrationRateLimiter(AuthRateLimiter authRateLimiter) {
        this.authRateLimiter = authRateLimiter;
    }

    public RegistrationRateLimiter(AppProperties appProperties, AuditService auditService, Clock clock) {
        this(new AuthRateLimiter(appProperties, auditService, clock));
    }

    public void checkAndConsume(String clientIp, String normalizedEmail) {
        authRateLimiter.checkRegister(clientIp, normalizedEmail);
    }
}
