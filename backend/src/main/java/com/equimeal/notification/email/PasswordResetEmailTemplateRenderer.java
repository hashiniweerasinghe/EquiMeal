package com.equimeal.notification.email;

import com.equimeal.common.config.AppProperties;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/**
 * Renders branded EquiMeal password-reset and password-change security notification emails.
 */
@Component
public class PasswordResetEmailTemplateRenderer {

    private final AppProperties.Security securityConfig;

    public PasswordResetEmailTemplateRenderer(AppProperties appProperties) {
        this.securityConfig = appProperties.security();
    }

    public EmailMessage renderResetLinkEmail(String recipientEmail, String fullName, String rawToken) {
        String safeDisplayName = sanitizeDisplayName(fullName);
        String escapedName = HtmlUtils.htmlEscape(safeDisplayName);
        String resetUrl = buildResetUrl(rawToken);
        String escapedUrl = HtmlUtils.htmlEscape(resetUrl);
        long ttlMinutes = securityConfig.passwordResetTokenTtlMinutes();

        String subject = "Reset your EquiMeal password";

        String htmlBody = """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>%s</title>
                </head>
                <body style="margin:0;padding:0;background-color:#F8FAF7;font-family:Inter,Arial,sans-serif;color:#172B23;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background-color:#F8FAF7;padding:32px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E2E8E4;border-radius:12px;overflow:hidden;">
                          <tr>
                            <td style="background-color:#14532D;padding:24px 28px;color:#FFFFFF;">
                              <div style="font-size:20px;font-weight:700;letter-spacing:-0.01em;">EquiMeal</div>
                              <div style="font-size:13px;color:#DCFCE7;margin-top:4px;">Equal Access. Better Nutrition.</div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:28px;">
                              <h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:#14532D;">Reset your EquiMeal password</h1>
                              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#172B23;">
                                Hello %s,
                              </p>
                              <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#475569;">
                                We received a request to reset the password for your EquiMeal account. Use the secure button below to choose a new passphrase.
                              </p>
                              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                                <tr>
                                  <td style="border-radius:8px;background-color:#15803D;">
                                    <a href="%s" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;">
                                      Reset Password
                                    </a>
                                  </td>
                                </tr>
                              </table>
                              <p style="margin:0 0 14px 0;font-size:13px;line-height:1.6;color:#475569;">
                                This reset link expires in <strong>%d minutes</strong> and can only be used once. If the button does not work, open this link in your browser:
                              </p>
                              <p style="margin:0 0 20px 0;padding:12px;background-color:#F1F5F3;border:1px solid #E2E8E4;border-radius:8px;font-size:12px;word-break:break-all;color:#172B23;">
                                %s
                              </p>
                              <div style="padding:12px 14px;background-color:#DCFCE7;border-radius:8px;font-size:13px;line-height:1.5;color:#14532D;">
                                <strong>Didn't request a password reset?</strong> No changes have been made. You can safely ignore this message, and your current password will stay active.
                              </div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:16px 28px;border-top:1px solid #E2E8E4;font-size:12px;color:#64748B;">
                              EquiMeal &mdash; Smart Food Distribution and Nutrition Support Platform
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(subject, escapedName, escapedUrl, ttlMinutes, escapedUrl);

        String textBody = """
                EquiMeal - Equal Access. Better Nutrition.

                Reset your EquiMeal password

                Hello %s,

                We received a request to reset the password for your EquiMeal account. Open the link below to set a new password:
                %s

                This reset link expires in %d minutes and can only be used once.

                Didn't request a password reset? You can safely ignore this message and your existing password remains unchanged.
                """.formatted(safeDisplayName, resetUrl, ttlMinutes);

        return new EmailMessage(recipientEmail, safeDisplayName, subject, htmlBody, textBody);
    }

    public EmailMessage renderPasswordChangedNotice(String recipientEmail, String fullName) {
        String safeDisplayName = sanitizeDisplayName(fullName);
        String escapedName = HtmlUtils.htmlEscape(safeDisplayName);
        String subject = "Your EquiMeal password was changed";

        String htmlBody = """
                <!DOCTYPE html>
                <html lang="en">
                <body style="margin:0;padding:0;background-color:#F8FAF7;font-family:Inter,Arial,sans-serif;color:#172B23;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background-color:#F8FAF7;padding:32px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E2E8E4;border-radius:12px;overflow:hidden;">
                          <tr>
                            <td style="background-color:#14532D;padding:24px 28px;color:#FFFFFF;">
                              <div style="font-size:20px;font-weight:700;">EquiMeal</div>
                              <div style="font-size:13px;color:#DCFCE7;margin-top:4px;">Security Notification</div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:28px;">
                              <h1 style="margin:0 0 12px 0;font-size:20px;color:#14532D;">Password updated</h1>
                              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#172B23;">Hello %s,</p>
                              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#475569;">
                                Your EquiMeal account password was recently changed. As a precaution, all active sign-in sessions have been signed out.
                              </p>
                              <p style="margin:0;font-size:13px;line-height:1.6;color:#475569;">
                                If you did not authorize this change, please contact platform support immediately and request a fresh reset.
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(escapedName);

        String textBody = """
                EquiMeal - Security Notification

                Hello %s,

                Your EquiMeal account password was recently changed and all active sessions have been signed out.
                If you did not perform this change, contact support immediately.
                """.formatted(safeDisplayName);

        return new EmailMessage(recipientEmail, safeDisplayName, subject, htmlBody, textBody);
    }

    public String buildResetUrl(String rawToken) {
        return securityConfig.frontendBaseUrl() + "/reset-password#token=" + rawToken;
    }

    private static String sanitizeDisplayName(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            return "EquiMeal Member";
        }
        String cleaned = fullName.replaceAll("[\\r\\n]+", " ").trim();
        return cleaned.isEmpty() ? "EquiMeal Member" : cleaned;
    }
}
