package com.equimeal.common.exception;

import java.time.Instant;
import java.util.Map;

/**
 * Standard API error envelope returned across all EquiMeal endpoints.
 */
public record ApiErrorResponse(
        Instant timestamp,
        int status,
        String error,
        String code,
        String message,
        String path,
        Map<String, String> fieldErrors
) {
    public static ApiErrorResponse of(
            int status,
            String error,
            String code,
            String message,
            String path,
            Map<String, String> fieldErrors
    ) {
        return new ApiErrorResponse(Instant.now(), status, error, code, message, path, fieldErrors);
    }
}
