package com.equimeal.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Login request payload. Email is trimmed for matching while password is never trimmed or truncated.
 */
public record LoginRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 255, message = "Email must not exceed 255 characters")
        String email,

        @NotNull(message = "Password is required")
        @Size(min = 1, max = 128, message = "Invalid password length")
        String password
) {
    public LoginRequest {
        email = email == null ? null : email.trim();
    }
}
