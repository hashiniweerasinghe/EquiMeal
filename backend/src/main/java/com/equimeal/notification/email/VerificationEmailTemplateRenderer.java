package com.equimeal.notification.email;

import com.equimeal.common.config.AppProperties;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/**
 * Renders branded EquiMeal verification emails using safe HTML escaping and fragment-based links
 * that minimize verification-token leakage through server logs or Referer headers.
 */
@Component
public class VerificationEmailTemplateRenderer {

    private final AppProperties.Security securityConfig;

    public VerificationEmailTemplateRenderer(AppProperties appProperties) {
        this.securityConfig = appProperties.security();
    }

    public EmailMessage render(String recipientEmail, String fullName, String rawToken) {
        String safeDisplayName = sanitizeDisplayName(fullName);
        String escapedName = HtmlUtils.htmlEscape(safeDisplayName);
        String verificationUrl = buildVerificationUrl(rawToken);
        String escapedUrl = HtmlUtils.htmlEscape(verificationUrl);
        long ttlHours = securityConfig.emailVerificationTokenTtlHours();

        String subject = "Verify your EquiMeal email address";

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
                              <h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:#14532D;">Verify your email address</h1>
                              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#172B23;">
                                Hello %s,
                              </p>
                              <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#475569;">
                                Thank you for registering with EquiMeal. Please confirm that you own this email address to continue onboarding your account across Sri Lanka's food redistribution network.
                              </p>
                              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                                <tr>
                                  <td style="border-radius:8px;background-color:#15803D;">
                                    <a href="%s" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;">
                                      Verify Email
                                    </a>
                                  </td>
                                </tr>
                              </table>
                              <p style="margin:0 0 14px 0;font-size:13px;line-height:1.6;color:#475569;">
                                This verification link expires in <strong>%d hours</strong> and can only be used once. If the button does not work, copy and paste this link into your browser:
                              </p>
                              <p style="margin:0 0 20px 0;padding:12px;background-color:#F1F5F3;border:1px solid #E2E8E4;border-radius:8px;font-size:12px;word-break:break-all;color:#172B23;">
                                %s
                              </p>
                              <div style="padding:12px 14px;background-color:#DCFCE7;border-radius:8px;font-size:13px;line-height:1.5;color:#14532D;">
                                <strong>Didn't request this?</strong> You can safely ignore this message. No account will be activated without verification.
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
                """.formatted(subject, escapedName, escapedUrl, ttlHours, escapedUrl);

        String textBody = """
                EquiMeal - Equal Access. Better Nutrition.

                Verify your email address

                Hello %s,

                Thank you for registering with EquiMeal. Open the link below to verify your email address:
                %s

                This verification link expires in %d hours and can only be used once.

                Didn't request this? You can safely ignore this message; your email will not be used without confirmation.
                """.formatted(safeDisplayName, verificationUrl, ttlHours);

        return new EmailMessage(recipientEmail, safeDisplayName, subject, htmlBody, textBody);
    }

    public String buildVerificationUrl(String rawToken) {
        return securityConfig.frontendBaseUrl() + "/verify-email#token=" + rawToken;
    }

    private static String sanitizeDisplayName(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            return "EquiMeal Member";
        }
        String cleaned = fullName.replaceAll("[\\r\\n]+", " ").trim();
        return cleaned.isEmpty() ? "EquiMeal Member" : cleaned;
    }
}
