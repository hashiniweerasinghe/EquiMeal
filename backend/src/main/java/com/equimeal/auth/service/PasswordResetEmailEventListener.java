package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.notification.email.EmailMessage;
import com.equimeal.notification.email.EmailSender;
import com.equimeal.notification.email.PasswordResetEmailTemplateRenderer;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Sends password-reset links and password-change notices strictly after transaction commit.
 */
@Component
public class PasswordResetEmailEventListener {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetEmailEventListener.class);

    private final EmailSender emailSender;
    private final PasswordResetEmailTemplateRenderer templateRenderer;
    private final AuditService auditService;

    public PasswordResetEmailEventListener(
            EmailSender emailSender,
            PasswordResetEmailTemplateRenderer templateRenderer,
            AuditService auditService
    ) {
        this.emailSender = emailSender;
        this.templateRenderer = templateRenderer;
        this.auditService = auditService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onPasswordResetRequested(PasswordResetEmailRequestedEvent event) {
        EmailMessage message = templateRenderer.renderResetLinkEmail(
                event.email(),
                event.fullName(),
                event.rawResetToken()
        );
        try {
            emailSender.send(message);
            auditService.recordIndependentEvent(
                    event.userId(),
                    "AUTH_PASSWORD_RESET_EMAIL_SENT",
                    "USER",
                    event.userId(),
                    Map.of("emailHashPrefix", AuditService.hashIdentifierPrefix(event.email())),
                    event.clientIp()
            );
        } catch (RuntimeException ex) {
            log.warn("Post-commit password reset email dispatch failed for userId={}", event.userId());
            auditService.recordIndependentEvent(
                    event.userId(),
                    "AUTH_PASSWORD_RESET_EMAIL_FAILED",
                    "USER",
                    event.userId(),
                    Map.of("emailHashPrefix", AuditService.hashIdentifierPrefix(event.email())),
                    event.clientIp()
            );
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onPasswordChanged(PasswordChangedNotificationEvent event) {
        EmailMessage notice = templateRenderer.renderPasswordChangedNotice(event.email(), event.fullName());
        try {
            emailSender.send(notice);
        } catch (RuntimeException ex) {
            log.warn("Password change notice delivery failed for userId={}", event.userId());
        }
    }
}
