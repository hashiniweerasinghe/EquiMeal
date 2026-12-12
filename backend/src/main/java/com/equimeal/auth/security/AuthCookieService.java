package com.equimeal.auth.security;

import com.equimeal.common.config.AppProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Arrays;
import java.util.Optional;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * Builds and clears host-only HttpOnly refresh-token cookies using consistent path and flags.
 */
@Component
public class AuthCookieService {

    private final AppProperties.Session sessionConfig;

    public AuthCookieService(AppProperties appProperties) {
        this.sessionConfig = appProperties.security().session();
    }

    public ResponseCookie buildRefreshCookie(String rawRefreshToken, long maxAgeSeconds) {
        return ResponseCookie.from(sessionConfig.cookieName(), rawRefreshToken)
                .httpOnly(true)
                .secure(sessionConfig.cookieSecure())
                .sameSite(sessionConfig.cookieSameSite())
                .path(sessionConfig.cookiePath())
                .maxAge(Math.max(0L, maxAgeSeconds))
                .build();
    }

    public ResponseCookie clearRefreshCookie() {
        return ResponseCookie.from(sessionConfig.cookieName(), "")
                .httpOnly(true)
                .secure(sessionConfig.cookieSecure())
                .sameSite(sessionConfig.cookieSameSite())
                .path(sessionConfig.cookiePath())
                .maxAge(0L)
                .build();
    }

    public Optional<String> extractRefreshToken(HttpServletRequest request) {
        if (request == null || request.getCookies() == null) {
            return Optional.empty();
        }
        return Arrays.stream(request.getCookies())
                .filter(cookie -> sessionConfig.cookieName().equals(cookie.getName()))
                .map(Cookie::getValue)
                .filter(val -> val != null && !val.isBlank())
                .findFirst();
    }

    public String getRefreshCookieName() {
        return sessionConfig.cookieName();
    }
}
