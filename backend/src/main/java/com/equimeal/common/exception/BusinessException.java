package com.equimeal.common.exception;

import org.springframework.http.HttpStatus;

/**
 * Base domain exception carrying an HTTP status and machine-readable error code.
 */
public class BusinessException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public BusinessException(String message, HttpStatus status, String code) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
