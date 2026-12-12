package com.equimeal.common.security;

import com.equimeal.auth.security.JsonSecurityErrorHandler;
import com.equimeal.auth.security.JwtTokenService;
import com.equimeal.auth.security.SessionAwareJwtAuthenticationConverter;
import com.equimeal.auth.security.TrustedOriginFilter;
import com.equimeal.common.config.AppProperties;
import java.util.Set;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.filter.CorsFilter;

/**
 * Configures stateless JWT bearer authentication, explicit CSRF & trusted-origin enforcement
 * for cookie-based auth routes, Argon2id password encoding, and least-privilege endpoint rules.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private static final Set<String> CSRF_PROTECTED_AUTH_PATHS = Set.of(
            "/api/v1/auth/login",
            "/api/v1/auth/refresh",
            "/api/v1/auth/logout",
            "/api/v1/auth/logout-all"
    );

    @Bean
    public PasswordEncoder passwordEncoder(AppProperties appProperties) {
        AppProperties.Argon2 argon2 = appProperties.security().argon2();
        return new Argon2PasswordEncoder(
                argon2.saltLength(),
                argon2.hashLength(),
                argon2.parallelism(),
                argon2.memoryKb(),
                argon2.iterations()
        );
    }

    /**
     * Suppresses Spring Boot's default generated in-memory user password while keeping
     * authentication handled explicitly through {@code LoginFoundationService} and RS256 JWTs.
     */
    @Bean
    public UserDetailsService disabledDefaultUserDetailsService() {
        return username -> {
            throw new UsernameNotFoundException("Default in-memory authentication is disabled.");
        };
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            AppProperties appProperties,
            JwtTokenService jwtTokenService,
            SessionAwareJwtAuthenticationConverter jwtAuthenticationConverter,
            TrustedOriginFilter trustedOriginFilter,
            JsonSecurityErrorHandler securityErrorHandler
    ) throws Exception {
        boolean exposeSwagger = appProperties.security() != null && appProperties.security().exposeSwagger();
        AppProperties.Csrf csrfConfig = appProperties.security().csrf();

        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepository.setCookieName(csrfConfig.cookieName());
        csrfRepository.setHeaderName(csrfConfig.headerName());
        csrfRepository.setCookieCustomizer(cookie -> cookie
                .secure(csrfConfig.cookieSecure())
                .sameSite(csrfConfig.cookieSameSite())
                .path("/")
        );

        CsrfTokenRequestAttributeHandler csrfRequestHandler = new CsrfTokenRequestAttributeHandler();

        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfRepository)
                        .csrfTokenRequestHandler(csrfRequestHandler)
                        .requireCsrfProtectionMatcher(request ->
                                HttpMethod.POST.matches(request.getMethod())
                                        && CSRF_PROTECTED_AUTH_PATHS.contains(request.getRequestURI())
                        )
                )
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(httpBasic -> httpBasic.disable())
                .formLogin(formLogin -> formLogin.disable())
                .addFilterBefore(trustedOriginFilter, CorsFilter.class)
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt
                                .decoder(jwtTokenService.getJwtDecoder())
                                .jwtAuthenticationConverter(jwtAuthenticationConverter)
                        )
                        .authenticationEntryPoint(securityErrorHandler)
                        .accessDeniedHandler(securityErrorHandler)
                )
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(securityErrorHandler)
                        .accessDeniedHandler(securityErrorHandler)
                )
                .authorizeHttpRequests(auth -> {
                    auth.requestMatchers(HttpMethod.GET, "/api/v1/health", "/actuator/health", "/actuator/health/**")
                            .permitAll();
                    auth.requestMatchers(HttpMethod.GET, "/api/v1/districts")
                            .permitAll();
                    auth.requestMatchers(HttpMethod.GET, "/api/v1/auth/csrf")
                            .permitAll();
                    auth.requestMatchers(
                                    HttpMethod.POST,
                                    "/api/v1/auth/register",
                                    "/api/v1/auth/login",
                                    "/api/v1/auth/refresh",
                                    "/api/v1/auth/logout",
                                    "/api/v1/auth/verify-email",
                                    "/api/v1/auth/resend-verification",
                                    "/api/v1/auth/forgot-password",
                                    "/api/v1/auth/reset-password"
                            )
                            .permitAll();
                    if (exposeSwagger) {
                        auth.requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll();
                    }
                    auth.anyRequest().authenticated();
                });

        return http.build();
    }
}
