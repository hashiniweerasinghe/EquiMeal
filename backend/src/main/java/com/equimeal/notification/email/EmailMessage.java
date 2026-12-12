package com.equimeal.notification.email;

/**
 * Immutable outbound transactional email payload.
 */
public record EmailMessage(
        String to,
        String recipientDisplayName,
        String subject,
        String htmlBody,
        String textBody
) {}
