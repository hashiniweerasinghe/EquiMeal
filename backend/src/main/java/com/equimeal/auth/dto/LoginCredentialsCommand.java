package com.equimeal.auth.dto;

/**
 * Internal credential-verification command consumed by {@code LoginFoundationService}.
 */
public record LoginCredentialsCommand(
        String email,
        String rawPassword,
        String ipAddress
) {}
