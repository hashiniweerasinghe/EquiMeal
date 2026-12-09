package com.equimeal.common.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Strongly-typed application configuration properties bound from {@code app.*}.
 */
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String name,
        String tagline,
        String phase,
        Cors cors,
        Security security
) {
    public record Cors(List<String> allowedOrigins) {
        public Cors {
            allowedOrigins = allowedOrigins == null ? List.of("http://localhost:3000") : List.copyOf(allowedOrigins);
        }
    }

    public record Security(boolean exposeSwagger) {}
}
