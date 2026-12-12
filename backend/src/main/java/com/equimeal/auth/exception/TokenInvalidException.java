package com.equimeal.auth.exception;

import com.equimeal.common.exception.BusinessException;
import org.springframework.http.HttpStatus;

/**
 * Thrown when an opaque refresh or security verification token is malformed, missing, expired, or consumed.
 */
public class TokenInvalidException extends BusinessException {

    public TokenInvalidException(HttpStatus status, String code, String message) {
        super(message, status, code);
    }
}
