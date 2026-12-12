package com.equimeal.auth.dto;

import java.time.Instant;

/**
 * Confirmation returned after a password reset and session revocation (never issues auth tokens).
 */
public record ResetPasswordResponse(
        String status,
        String message,
        Instant timestamp
) {}
