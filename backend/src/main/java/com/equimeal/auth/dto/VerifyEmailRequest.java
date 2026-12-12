package com.equimeal.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * POST payload submitted to consume a single-use email verification token.
 */
public record VerifyEmailRequest(
        @NotBlank(message = "Verification token is required")
        @Size(min = 16, max = 256, message = "Verification token format is invalid")
        String token
) {
    public VerifyEmailRequest {
        token = token == null ? null : token.trim();
    }
}
