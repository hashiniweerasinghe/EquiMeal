package com.equimeal.auth.service;

import java.util.UUID;

/**
 * In-memory post-commit domain event dispatched after a successful password change.
 */
public record PasswordChangedNotificationEvent(
        UUID userId,
        String email,
        String fullName,
        String clientIp
) {}
