package com.equimeal.auth.dto;

import java.time.Instant;

/**
 * Uniform enumeration-resistant registration response omitting account-existence indicators and PII.
 */
public record RegisterResponse(
        String status,
        String message,
        Instant timestamp
) {
    public static RegisterResponse accepted() {
        return new RegisterResponse(
                "ACCEPTED",
                "If the provided registration details are valid and eligible, your submission has been accepted for verification.",
                Instant.now()
        );
    }
}
