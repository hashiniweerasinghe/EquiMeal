package com.equimeal.auth.exception;

import com.equimeal.common.exception.BusinessException;
import org.springframework.http.HttpStatus;

/**
 * Thrown when a previously rotated or revoked refresh token is presented again,
 * indicating potential token replay and triggering token-family revocation.
 */
public class TokenReplayDetectedException extends BusinessException {

    public TokenReplayDetectedException() {
        super(
                "Refresh session is no longer valid due to detected token reuse. Please sign in again.",
                HttpStatus.UNAUTHORIZED,
                "REFRESH_TOKEN_REUSE_DETECTED"
        );
    }
}
