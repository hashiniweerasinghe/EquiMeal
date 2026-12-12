package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.notification.email.EmailMessage;
import com.equimeal.notification.email.EmailSender;
import com.equimeal.notification.email.VerificationEmailTemplateRenderer;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Dispatches verification emails strictly after database transaction commit,
 * isolating account creation from transient email provider failures.
 */
@Component
public class VerificationEmailEventListener {

    private static final Logger log = LoggerFactory.getLogger(VerificationEmailEventListener.class);

    private final EmailSender emailSender;
    private final VerificationEmailTemplateRenderer templateRenderer;
    private final AuditService auditService;

    public VerificationEmailEventListener(
            EmailSender emailSender,
            VerificationEmailTemplateRenderer templateRenderer,
            AuditService auditService
    ) {
        this.emailSender = emailSender;
        this.templateRenderer = templateRenderer;
        this.auditService = auditService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onVerificationEmailRequested(VerificationEmailRequestedEvent event) {
        EmailMessage message = templateRenderer.render(
                event.email(),
                event.fullName(),
                event.rawVerificationToken()
        );

        try {
            emailSender.send(message);
            auditService.recordIndependentEvent(
                    event.userId(),
                    "AUTH_VERIFICATION_EMAIL_SENT",
                    "USER",
                    event.userId(),
                    Map.of("emailHashPrefix", AuditService.hashIdentifierPrefix(event.email())),
                    event.clientIp()
            );
        } catch (RuntimeException ex) {
            log.warn(
                    "Post-commit verification email dispatch failed for userId={}",
                    event.userId()
            );
            auditService.recordIndependentEvent(
                    event.userId(),
                    "AUTH_VERIFICATION_EMAIL_FAILED",
                    "USER",
                    event.userId(),
                    Map.of("emailHashPrefix", AuditService.hashIdentifierPrefix(event.email())),
                    event.clientIp()
            );
        }
    }
}
