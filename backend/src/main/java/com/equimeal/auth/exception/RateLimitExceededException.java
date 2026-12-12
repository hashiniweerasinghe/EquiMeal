package com.equimeal.auth.exception;

import com.equimeal.common.exception.BusinessException;
import org.springframework.http.HttpStatus;

/**
 * Thrown when an authentication endpoint exceeds configured request rate limits.
 */
public class RateLimitExceededException extends BusinessException {

    private final long retryAfterSeconds;

    public RateLimitExceededException(long retryAfterSeconds) {
        this(retryAfterSeconds, "Too many requests. Please try again later.");
    }

    public RateLimitExceededException(long retryAfterSeconds, String message) {
        super(message, HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMIT_EXCEEDED");
        this.retryAfterSeconds = Math.max(1L, retryAfterSeconds);
    }

    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
