package com.equimeal.auth.dto;

import com.equimeal.auth.security.ValidPassword;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Payload consuming a single-use password-reset token and applying a new Argon2id password.
 */
public record ResetPasswordRequest(
        @NotBlank(message = "Reset token is required")
        @Size(min = 16, max = 256, message = "Reset token format is invalid")
        String token,

        @NotNull(message = "New password is required")
        @ValidPassword
        String newPassword
) {
    public ResetPasswordRequest {
        token = token == null ? null : token.trim();
    }
}
