package com.equimeal.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload to trigger a rate-limited verification email resend.
 */
public record ResendVerificationRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 255, message = "Email must not exceed 255 characters")
        String email
) {
    public ResendVerificationRequest {
        email = email == null ? null : email.trim();
    }
}
