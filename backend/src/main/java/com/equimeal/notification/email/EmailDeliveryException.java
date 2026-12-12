package com.equimeal.notification.email;

/**
 * Thrown when an outbound email adapter fails to transmit a transactional message.
 */
public class EmailDeliveryException extends RuntimeException {

    public EmailDeliveryException(String message) {
        super(message);
    }

    public EmailDeliveryException(String message, Throwable cause) {
        super(message, cause);
    }
}
