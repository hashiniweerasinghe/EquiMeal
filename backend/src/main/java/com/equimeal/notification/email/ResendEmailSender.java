package com.equimeal.notification.email;

import com.equimeal.common.config.AppProperties;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Production HTTPS API email adapter for Resend using explicit timeouts and credential protection.
 */
@Component
@ConditionalOnProperty(name = "app.email.provider", havingValue = "resend")
public class ResendEmailSender implements EmailSender {

    private final RestClient restClient;
    private final AppProperties.Email emailConfig;

    public ResendEmailSender(AppProperties appProperties) {
        this.emailConfig = appProperties.email();
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        int timeoutMs = emailConfig.resend().timeoutMs();
        requestFactory.setConnectTimeout(Duration.ofMillis(timeoutMs));
        requestFactory.setReadTimeout(Duration.ofMillis(timeoutMs));

        this.restClient = RestClient.builder()
                .baseUrl(emailConfig.resend().baseUrl())
                .requestFactory(requestFactory)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + emailConfig.resend().apiKey())
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Override
    public void send(EmailMessage message) {
        Map<String, Object> payload = Map.of(
                "from", emailConfig.fromName() + " <" + emailConfig.fromAddress() + ">",
                "to", List.of(message.to()),
                "subject", message.subject(),
                "html", message.htmlBody(),
                "text", message.textBody()
        );

        try {
            restClient.post()
                    .uri("/emails")
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            throw new EmailDeliveryException("Resend API email delivery failed", ex);
        }
    }
}
