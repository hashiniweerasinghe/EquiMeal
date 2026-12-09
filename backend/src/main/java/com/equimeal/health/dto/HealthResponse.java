package com.equimeal.health.dto;

import java.time.Instant;

/**
 * Public health status DTO returned by {@code GET /api/v1/health}.
 */
public record HealthResponse(
        String application,
        String tagline,
        String phase,
        String status,
        String database,
        Instant timestamp
) {}
