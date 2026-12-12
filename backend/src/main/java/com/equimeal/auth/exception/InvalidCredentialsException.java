package com.equimeal.auth.exception;

import com.equimeal.common.exception.BusinessException;
import org.springframework.http.HttpStatus;

/**
 * Generic credential rejection exception preventing account-existence disclosure.
 */
public class InvalidCredentialsException extends BusinessException {

    public InvalidCredentialsException() {
        super("Invalid email or password", HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS");
    }
}
