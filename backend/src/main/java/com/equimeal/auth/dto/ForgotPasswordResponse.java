package com.equimeal.auth.dto;

import java.time.Instant;

/**
 * Uniform enumeration-resistant response for password-reset requests.
 */
public record ForgotPasswordResponse(
        String status,
        String message,
        Instant timestamp
) {
    public static ForgotPasswordResponse accepted() {
        return new ForgotPasswordResponse(
                "ACCEPTED",
                "If an eligible verified account matches this email, password reset instructions will be sent shortly.",
                Instant.now()
        );
    }
}
