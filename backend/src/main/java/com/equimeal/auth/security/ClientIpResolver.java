package com.equimeal.auth.security;

import com.equimeal.common.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;

/**
 * Extracts client IP safely, trusting forwarded headers only when explicitly configured behind a proxy.
 */
@Component
public class ClientIpResolver {

    private final boolean trustProxyHeaders;

    public ClientIpResolver(AppProperties appProperties) {
        this.trustProxyHeaders = appProperties.security().rateLimit().trustProxyHeaders();
    }

    public String resolve(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        if (trustProxyHeaders) {
            String forwardedFor = request.getHeader("X-Forwarded-For");
            if (forwardedFor != null && !forwardedFor.isBlank()) {
                String firstHop = forwardedFor.split(",")[0].trim();
                if (!firstHop.isBlank() && firstHop.length() <= 45) {
                    return firstHop;
                }
            }
        }
        String remoteAddr = request.getRemoteAddr();
        if (remoteAddr == null || remoteAddr.isBlank()) {
            return "unknown";
        }
        return remoteAddr.length() > 45 ? remoteAddr.substring(0, 45) : remoteAddr;
    }
}
