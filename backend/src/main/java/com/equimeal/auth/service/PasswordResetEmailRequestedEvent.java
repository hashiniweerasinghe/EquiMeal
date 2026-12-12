package com.equimeal.auth.service;

import java.util.UUID;

/**
 * In-memory post-commit domain event carrying transient reset token material until email dispatch.
 */
public record PasswordResetEmailRequestedEvent(
        UUID userId,
        String email,
        String fullName,
        String rawResetToken,
        String clientIp
) {}
