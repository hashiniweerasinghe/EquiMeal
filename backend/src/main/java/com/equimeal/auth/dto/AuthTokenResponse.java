package com.equimeal.auth.dto;

import java.time.Instant;

/**
 * Response returned upon login or refresh containing the short-lived bearer access token
 * and safe user state. Refresh tokens are delivered exclusively via HttpOnly cookies.
 */
public record AuthTokenResponse(
        String tokenType,
        String accessToken,
        Instant expiresAt,
        long expiresIn,
        CurrentUserResponse user
) {
    public static AuthTokenResponse bearer(
            String accessToken,
            Instant expiresAt,
            long expiresIn,
            CurrentUserResponse user
    ) {
        return new AuthTokenResponse("Bearer", accessToken, expiresAt, expiresIn, user);
    }
}
