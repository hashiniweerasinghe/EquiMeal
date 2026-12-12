package com.equimeal.auth.service;

import java.util.UUID;

/**
 * In-memory post-commit domain event holding transient verification-token material only until dispatch.
 * Never persisted in any outbox table or serialized to logs.
 */
public record VerificationEmailRequestedEvent(
        UUID userId,
        String email,
        String fullName,
        String rawVerificationToken,
        String clientIp
) {}
