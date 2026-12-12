package com.equimeal.auth.dto;

import java.time.Instant;

/**
 * Uniform enumeration-resistant resend-verification response.
 */
public record ResendVerificationResponse(
        String status,
        String message,
        Instant timestamp
) {
    public static ResendVerificationResponse accepted() {
        return new ResendVerificationResponse(
                "ACCEPTED",
                "If an eligible unverified account matches this email, a verification link will be sent shortly.",
                Instant.now()
        );
    }
}
