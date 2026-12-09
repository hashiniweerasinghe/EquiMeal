package com.equimeal.common.security;

import com.equimeal.common.config.AppProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

/**
 * Configures secure default HTTP security rules for Phase 02.
 * Only public health endpoints (and Swagger UI when explicitly enabled in dev) are permitted.
 *
 * <p>CSRF is disabled here because Phase 02 exposes only stateless GET health endpoints.
 * When cookie-backed refresh/logout endpoints are added in Phase 06, CSRF or origin/double-submit
 * protection must be re-evaluated for those cookie-authenticated routes.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, AppProperties appProperties) throws Exception {
        boolean exposeSwagger = appProperties.security() != null && appProperties.security().exposeSwagger();

        http
                .cors(Customizer.withDefaults())
                // Stateless REST API with no session cookies in Phase 02; revisit for cookie-based refresh in Phase 06.
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(httpBasic -> httpBasic.disable())
                .formLogin(formLogin -> formLogin.disable())
                .exceptionHandling(ex -> ex.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .authorizeHttpRequests(auth -> {
                    auth.requestMatchers(HttpMethod.GET, "/api/v1/health", "/actuator/health", "/actuator/health/**")
                            .permitAll();
                    if (exposeSwagger) {
                        auth.requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll();
                    }
                    auth.anyRequest().authenticated();
                });

        return http.build();
    }
}
