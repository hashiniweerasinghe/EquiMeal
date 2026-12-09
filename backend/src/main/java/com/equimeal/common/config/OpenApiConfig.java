package com.equimeal.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configures Springdoc OpenAPI metadata for EquiMeal REST APIs.
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI equimealOpenApi(AppProperties appProperties) {
        return new OpenAPI()
                .info(new Info()
                        .title(appProperties.name() + " API")
                        .description("EquiMeal – Smart Food Distribution and Nutrition Support Platform REST API")
                        .version("v1"));
    }
}
