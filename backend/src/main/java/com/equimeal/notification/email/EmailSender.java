package com.equimeal.notification.email;

/**
 * Provider-independent abstraction for outbound transactional email delivery.
 */
public interface EmailSender {

    void send(EmailMessage message) throws EmailDeliveryException;
}
