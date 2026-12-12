package com.equimeal.notification.email;

import com.equimeal.audit.service.AuditService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Safe non-production local no-op adapter when SMTP or Resend is intentionally disabled.
 * Never logs raw tokens, verification URLs, or full email addresses.
 */
@Component
@ConditionalOnProperty(name = "app.email.provider", havingValue = "noop", matchIfMissing = true)
public class DevelopmentNoopEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(DevelopmentNoopEmailSender.class);

    @Override
    public void send(EmailMessage message) {
        log.info(
                "Non-production email dispatch handled by noop adapter (recipientHashPrefix={}, subject={})",
                AuditService.hashIdentifierPrefix(message.to()),
                message.subject()
        );
    }
}
