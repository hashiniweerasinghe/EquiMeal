package com.equimeal.auth.security;

import com.equimeal.common.config.AppProperties;
import com.equimeal.user.entity.User;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.proc.JWSVerificationKeySelector;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jwt.proc.ConfigurableJWTProcessor;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

/**
 * Issues and cryptographically validates EquiMeal RS256 JWT access tokens.
 * Rejects unsigned tokens, non-RS256 algorithms, invalid signatures, wrong issuer/audience,
 * missing required claims, and expired tokens beyond configured clock skew.
 */
@Service
public class JwtTokenService {

    private final AppProperties.Jwt jwtConfig;
    private final JwtKeyManager keyManager;
    private final JwtEncoder jwtEncoder;
    private final JwtDecoder jwtDecoder;
    private final Clock clock;

    @Autowired
    public JwtTokenService(AppProperties appProperties, JwtKeyManager keyManager) {
        this(appProperties, keyManager, Clock.systemUTC());
    }

    public JwtTokenService(AppProperties appProperties, JwtKeyManager keyManager, Clock clock) {
        this.jwtConfig = appProperties.security().jwt();
        this.keyManager = keyManager;
        this.clock = clock;
        this.jwtEncoder = new NimbusJwtEncoder(keyManager.getSigningJwkSource());
        this.jwtDecoder = buildStrictRs256Decoder(jwtConfig, keyManager, clock);
    }

    public IssuedAccessToken issueAccessToken(User user, UUID sessionFamilyId) {
        Instant issuedAt = clock.instant();
        Instant expiresAt = issuedAt.plusSeconds(jwtConfig.accessTokenTtlSeconds());
        String jwtId = UUID.randomUUID().toString();

        JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256)
                .keyId(keyManager.getActiveKeyId())
                .type("JWT")
                .build();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(jwtConfig.issuer())
                .audience(List.of(jwtConfig.audience()))
                .subject(user.getId().toString())
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .id(jwtId)
                .claim("role", user.getRole().name())
                .claim("sid", sessionFamilyId.toString())
                .build();

        Jwt encoded = jwtEncoder.encode(JwtEncoderParameters.from(header, claims));
        return new IssuedAccessToken(
                encoded.getTokenValue(),
                expiresAt,
                jwtConfig.accessTokenTtlSeconds(),
                jwtId
        );
    }

    public JwtDecoder getJwtDecoder() {
        return jwtDecoder;
    }

    public Jwt decodeAndValidate(String rawToken) {
        return jwtDecoder.decode(rawToken);
    }

    private static JwtDecoder buildStrictRs256Decoder(
            AppProperties.Jwt jwtConfig,
            JwtKeyManager keyManager,
            Clock clock
    ) {
        ConfigurableJWTProcessor<SecurityContext> processor = new DefaultJWTProcessor<>();
        // Restrict verification strictly to RS256 keys from our trusted JWK set (rejects alg=none, HS256, ES256, etc.).
        processor.setJWSKeySelector(
                new JWSVerificationKeySelector<>(JWSAlgorithm.RS256, keyManager.getVerificationJwkSource())
        );
        // Delegate timestamp verification to Spring's JwtTimestampValidator so configured clockSkewSeconds and Clock apply consistently.
        processor.setJWTClaimsSetVerifier((claims, context) -> {});

        NimbusJwtDecoder decoder = new NimbusJwtDecoder(processor);
        JwtTimestampValidator timestampValidator =
                new JwtTimestampValidator(Duration.ofSeconds(jwtConfig.clockSkewSeconds()));
        timestampValidator.setClock(clock);

        OAuth2TokenValidator<Jwt> validator = new DelegatingOAuth2TokenValidator<>(
                timestampValidator,
                new JwtIssuerValidator(jwtConfig.issuer()),
                new JwtClaimValidator<List<String>>(
                        "aud",
                        aud -> aud != null && aud.contains(jwtConfig.audience())
                ),
                new JwtClaimValidator<Instant>("exp", exp -> exp != null),
                new JwtClaimValidator<String>("sub", JwtTokenService::isValidUuid),
                new JwtClaimValidator<String>("sid", JwtTokenService::isValidUuid),
                new JwtClaimValidator<String>("jti", jti -> jti != null && !jti.isBlank()),
                new JwtClaimValidator<String>("role", role -> role != null && !role.isBlank())
        );

        decoder.setJwtValidator(validator);
        return decoder;
    }

    private static boolean isValidUuid(String raw) {
        if (raw == null || raw.isBlank()) {
            return false;
        }
        try {
            UUID.fromString(raw);
            return true;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    public record IssuedAccessToken(
            String tokenValue,
            Instant expiresAt,
            long expiresInSeconds,
            String jwtId
    ) {}
}
