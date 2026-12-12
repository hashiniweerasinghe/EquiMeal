package com.equimeal.notification.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.equimeal.common.config.AppProperties;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

class EmailTemplateAndResendAdapterTest {

    @Test
    void rendersEscapedBrandedTemplateWithFragmentVerificationLink() {
        AppProperties properties = new AppProperties(
                "EquiMeal",
                "Equal Access. Better Nutrition.",
                "Test",
                new AppProperties.Cors(List.of("http://localhost:3000")),
                AppProperties.Security.defaults(),
                AppProperties.Email.defaults()
        );
        VerificationEmailTemplateRenderer renderer = new VerificationEmailTemplateRenderer(properties);

        EmailMessage email = renderer.render(
                "amaya@equimeal.lk",
                "Amaya <script>alert(1)</script>",
                "raw-token-abc-123"
        );

        assertThat(email.subject()).contains("EquiMeal");
        assertThat(email.htmlBody()).contains("#14532D").contains("#15803D").contains("#F8FAF7");
        assertThat(email.htmlBody()).contains("http://localhost:3000/verify-email#token=raw-token-abc-123");
        assertThat(email.htmlBody()).doesNotContain("?token=");
        assertThat(email.htmlBody()).doesNotContain("<script>");
        assertThat(email.htmlBody()).contains("&lt;script&gt;alert(1)&lt;/script&gt;");
        assertThat(email.textBody()).contains("http://localhost:3000/verify-email#token=raw-token-abc-123");
        assertThat(email.textBody()).contains("24 hours");
    }

    @Test
    void resendAdapterSendsAuthorizedJsonAndWrapsFailuresSafely() throws IOException {
        AtomicInteger statusCode = new AtomicInteger(200);
        AtomicReference<String> authHeader = new AtomicReference<>();
        AtomicReference<String> requestBody = new AtomicReference<>();

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/emails", exchange -> {
            authHeader.set(exchange.getRequestHeaders().getFirst("Authorization"));
            requestBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] responseBytes = "{\"id\":\"msg_123\"}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(statusCode.get(), responseBytes.length);
            exchange.getResponseBody().write(responseBytes);
            exchange.close();
        });
        server.start();

        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            AppProperties props = new AppProperties(
                    "EquiMeal",
                    "Equal Access. Better Nutrition.",
                    "Test",
                    new AppProperties.Cors(List.of("http://localhost:3000")),
                    AppProperties.Security.defaults(),
                    new AppProperties.Email(
                            "resend",
                            "no-reply@equimeal.lk",
                            "EquiMeal",
                            new AppProperties.Email.Resend("re_test_mock_token", baseUrl, 3000)
                    )
            );
            ResendEmailSender sender = new ResendEmailSender(props);
            EmailMessage msg = new EmailMessage(
                    "recipient@equimeal.lk",
                    "Amaya Perera",
                    "Verify your EquiMeal email address",
                    "<p>Verify</p>",
                    "Verify"
            );

            sender.send(msg);
            assertThat(authHeader.get()).isEqualTo("Bearer re_test_mock_token");
            assertThat(requestBody.get()).contains("recipient@equimeal.lk").contains("no-reply@equimeal.lk");

            statusCode.set(500);
            assertThatThrownBy(() -> sender.send(msg))
                    .isInstanceOf(EmailDeliveryException.class);
        } finally {
            server.stop(0);
        }
    }
}
