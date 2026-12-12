package com.equimeal.auth.security;

import com.equimeal.common.exception.BusinessException;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Validates contextual password safety against user identifiers without mutating the raw password.
 */
@Component
public class PasswordPolicyValidator {

    public void validateContextualStrength(String rawPassword, String normalizedEmail, String fullName) {
        if (rawPassword == null || rawPassword.isBlank()) {
            throw invalidPassword("Password must not be blank.");
        }
        if (rawPassword.length() < PasswordConstraintValidator.MIN_LENGTH
                || rawPassword.length() > PasswordConstraintValidator.MAX_LENGTH) {
            throw invalidPassword(
                    "Password must be between "
                            + PasswordConstraintValidator.MIN_LENGTH
                            + " and "
                            + PasswordConstraintValidator.MAX_LENGTH
                            + " characters."
            );
        }

        String lowerPassword = rawPassword.toLowerCase(Locale.ROOT);
        if (normalizedEmail != null && !normalizedEmail.isBlank()) {
            if (lowerPassword.equals(normalizedEmail) || lowerPassword.contains(normalizedEmail)) {
                throw invalidPassword("Password must not contain your email address.");
            }
            int atIndex = normalizedEmail.indexOf('@');
            if (atIndex > 2) {
                String localPart = normalizedEmail.substring(0, atIndex);
                if (lowerPassword.equals(localPart)) {
                    throw invalidPassword("Password must not match your email username.");
                }
            }
        }

        if (fullName != null) {
            String normalizedName = fullName.trim().toLowerCase(Locale.ROOT);
            if (normalizedName.length() >= 4
                    && (lowerPassword.equals(normalizedName) || lowerPassword.trim().equals(normalizedName))) {
                throw invalidPassword("Password must not match your full name.");
            }
        }
    }

    private static BusinessException invalidPassword(String message) {
        return new BusinessException(
                "Request validation failed",
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                Map.of("password", message)
        );
    }
}
