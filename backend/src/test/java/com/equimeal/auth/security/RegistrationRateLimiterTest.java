package com.equimeal.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.exception.RateLimitExceededException;
import com.equimeal.common.config.AppProperties;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class RegistrationRateLimiterTest {

    @Test
    void enforcesPerIpAndPerEmailLimitsAndResetsAfterWindow() {
        AuditService auditService = mock(AuditService.class);
        AtomicReference<Instant> currentTime = new AtomicReference<>(Instant.parse("2026-12-10T12:00:00Z"));
        Clock clock = new Clock() {
            @Override
            public ZoneOffset getZone() {
                return ZoneOffset.UTC;
            }

            @Override
            public Clock withZone(java.time.ZoneId zone) {
                return this;
            }

            @Override
            public Instant instant() {
                return currentTime.get();
            }
        };

        AppProperties properties = AppProperties.of(
                "EquiMeal",
                "Equal Access. Better Nutrition.",
                "Test",
                new AppProperties.Cors(List.of("http://localhost:3000")),
                AppProperties.Security.withRateLimit(
                        AppProperties.RateLimit.forRegistrationTests(60, 3, 2, 4, false)
                )
        );
        RegistrationRateLimiter limiter = new RegistrationRateLimiter(properties, auditService, clock);

        limiter.checkAndConsume("198.51.100.10", "alpha@equimeal.lk");
        limiter.checkAndConsume("198.51.100.10", "alpha@equimeal.lk");

        assertThatThrownBy(() -> limiter.checkAndConsume("198.51.100.10", "alpha@equimeal.lk"))
                .isInstanceOf(RateLimitExceededException.class)
                .satisfies(ex -> assertThat(((RateLimitExceededException) ex).getRetryAfterSeconds()).isPositive());

        verify(auditService).recordIndependentEvent(
                eq(null),
                eq("AUTH_REGISTER_RATE_LIMITED"),
                eq("AUTH"),
                eq(null),
                any(),
                eq("198.51.100.10")
        );

        currentTime.set(currentTime.get().plusSeconds(61));
        limiter.checkAndConsume("198.51.100.10", "alpha@equimeal.lk");
    }

    @Test
    void clientIpResolverIgnoresSpoofedForwardedHeaderWhenUntrusted() {
        AppProperties untrustedProps = buildProps(false);
        ClientIpResolver untrustedResolver = new ClientIpResolver(untrustedProps);

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("10.0.0.5");
        request.addHeader("X-Forwarded-For", "203.0.113.99, 10.0.0.1");

        assertThat(untrustedResolver.resolve(request)).isEqualTo("10.0.0.5");

        AppProperties trustedProps = buildProps(true);
        ClientIpResolver trustedResolver = new ClientIpResolver(trustedProps);
        assertThat(trustedResolver.resolve(request)).isEqualTo("203.0.113.99");
    }

    private static AppProperties buildProps(boolean trustProxyHeaders) {
        return AppProperties.of(
                "EquiMeal",
                "Equal Access. Better Nutrition.",
                "Test",
                new AppProperties.Cors(List.of("http://localhost:3000")),
                AppProperties.Security.withRateLimit(
                        AppProperties.RateLimit.forRegistrationTests(60, 10, 5, 100, trustProxyHeaders)
                )
        );
    }
}
