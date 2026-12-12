package com.equimeal.auth.dto;

/**
 * CSRF bootstrap descriptor returned by {@code GET /api/v1/auth/csrf} for browser clients.
 */
public record CsrfTokenResponse(
        String token,
        String headerName,
        String parameterName
) {}
