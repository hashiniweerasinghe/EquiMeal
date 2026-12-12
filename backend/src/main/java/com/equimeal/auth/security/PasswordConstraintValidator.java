package com.equimeal.auth.security;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import java.util.Locale;
import java.util.Set;

/**
 * Enforces OWASP/NIST-aligned structural password checks on raw un-trimmed input:
 * 15-128 Unicode characters, non-blank, not a single repeated character, and not a common weak passphrase.
 */
public class PasswordConstraintValidator implements ConstraintValidator<ValidPassword, String> {

    public static final int MIN_LENGTH = 15;
    public static final int MAX_LENGTH = 128;

    private static final Set<String> COMMON_WEAK_PASSWORDS = Set.of(
            "password1234567",
            "password12345678",
            "123456789012345",
            "1234567890123456",
            "qwertyuiopasdfg",
            "letmeinplease12",
            "equimeal1234567",
            "equimealpassword"
    );

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null) {
            return true; // Let @NotNull report missing field cleanly when present
        }
        if (value.isBlank()) {
            return failWith(context, "Password must not be blank.");
        }
        int length = value.length();
        if (length < MIN_LENGTH || length > MAX_LENGTH) {
            return failWith(
                    context,
                    "Password must be between " + MIN_LENGTH + " and " + MAX_LENGTH + " characters."
            );
        }
        if (value.codePoints().distinct().count() <= 2) {
            return failWith(context, "Password is too repetitive. Please choose a stronger passphrase.");
        }
        String lower = value.toLowerCase(Locale.ROOT);
        if (COMMON_WEAK_PASSWORDS.contains(lower)) {
            return failWith(context, "This password is too common. Please choose a unique passphrase.");
        }
        return true;
    }

    private static boolean failWith(ConstraintValidatorContext context, String message) {
        context.disableDefaultConstraintViolation();
        context.buildConstraintViolationWithTemplate(message).addConstraintViolation();
        return false;
    }
}
