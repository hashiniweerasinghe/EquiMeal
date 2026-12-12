package com.equimeal.auth.security;

import com.equimeal.audit.service.AuditService;
import com.equimeal.common.config.AppProperties;
import com.equimeal.common.exception.ApiErrorResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/**
 * Enforces explicit trusted-origin and Fetch Metadata checks on state-changing authentication
 * endpoints so attackers cannot forge cross-site cookie-bearing requests.
 */
@Component
public class TrustedOriginFilter extends OncePerRequestFilter {

    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");

    private final Set<String> allowedOrigins;
    private final AuditService auditService;
    private final ClientIpResolver clientIpResolver;
    private final ObjectMapper objectMapper;

    public TrustedOriginFilter(
            AppProperties appProperties,
            AuditService auditService,
            ClientIpResolver clientIpResolver,
            ObjectMapper objectMapper
    ) {
        this.allowedOrigins = appProperties.cors().allowedOrigins().stream()
                .map(TrustedOriginFilter::normalizeOrigin)
                .collect(Collectors.toUnmodifiableSet());
        this.auditService = auditService;
        this.clientIpResolver = clientIpResolver;
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String uri = request.getRequestURI();
        return SAFE_METHODS.contains(request.getMethod()) || uri == null || !uri.startsWith("/api/v1/auth/");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String originHeader = request.getHeader(HttpHeaders.ORIGIN);
        if (originHeader != null && !originHeader.isBlank()) {
            String normalized = normalizeOrigin(originHeader);
            if ("null".equalsIgnoreCase(originHeader.trim()) || !allowedOrigins.contains(normalized)) {
                rejectUntrustedOrigin(request, response, "UNTRUSTED_ORIGIN_HEADER");
                return;
            }
            filterChain.doFilter(request, response);
            return;
        }

        String secFetchSite = request.getHeader("Sec-Fetch-Site");
        if (secFetchSite != null && "cross-site".equalsIgnoreCase(secFetchSite.trim())) {
            rejectUntrustedOrigin(request, response, "CROSS_SITE_FETCH_METADATA");
            return;
        }

        String refererHeader = request.getHeader(HttpHeaders.REFERER);
        if (refererHeader != null && !refererHeader.isBlank()) {
            String refererOrigin = extractOriginFromReferer(refererHeader);
            if (refererOrigin == null || !allowedOrigins.contains(refererOrigin)) {
                rejectUntrustedOrigin(request, response, "UNTRUSTED_REFERER_HEADER");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private void rejectUntrustedOrigin(
            HttpServletRequest request,
            HttpServletResponse response,
            String reason
    ) throws IOException {
        auditService.recordIndependentEvent(
                null,
                "AUTH_UNTRUSTED_ORIGIN_REJECTED",
                "AUTH",
                null,
                Map.of("reason", reason, "path", request.getRequestURI()),
                clientIpResolver.resolve(request)
        );
        ApiErrorResponse error = ApiErrorResponse.of(
                HttpStatus.FORBIDDEN.value(),
                HttpStatus.FORBIDDEN.getReasonPhrase(),
                "UNTRUSTED_ORIGIN",
                "Request origin is not permitted for authentication operations",
                request.getRequestURI(),
                Map.of()
        );
        response.setStatus(HttpStatus.FORBIDDEN.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
        objectMapper.writeValue(response.getWriter(), error);
    }

    private static String normalizeOrigin(String origin) {
        return origin.trim().replaceAll("/+$", "").toLowerCase();
    }

    private static String extractOriginFromReferer(String referer) {
        try {
            URI uri = URI.create(referer.trim());
            if (uri.getScheme() == null || uri.getHost() == null) {
                return null;
            }
            String portPart = uri.getPort() > 0 ? ":" + uri.getPort() : "";
            return (uri.getScheme() + "://" + uri.getHost() + portPart).toLowerCase();
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
