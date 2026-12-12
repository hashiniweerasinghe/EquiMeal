package com.equimeal.auth.exception;

import com.equimeal.common.exception.BusinessException;
import org.springframework.http.HttpStatus;

/**
 * Thrown after valid credential verification when an account lifecycle state bars sign-in.
 */
public class AccountLifecycleException extends BusinessException {

    public AccountLifecycleException(HttpStatus status, String code, String message) {
        super(message, status, code);
    }
}
