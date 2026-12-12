package com.equimeal.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.equimeal.common.config.AppProperties;
import com.equimeal.common.enums.UserRole;
import com.equimeal.user.entity.User;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import com.nimbusds.jwt.SignedJWT;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.DefaultResourceLoader;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.test.util.ReflectionTestUtils;

class JwtTokenAndKeySecurityTest {

    @Test
    void issuesAndValidatesRs256AccessTokenWithRequiredClaimsAndRejectsExpiredTamperedAndBadAlgTokens()
            throws Exception {
        KeyPair primaryPair = generateRsaKeyPair(2048);
        KeyPair foreignPair = generateRsaKeyPair(2048);

        AtomicReference<Instant> currentTime = new AtomicReference<>(Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS));
        Clock mutableClock = new Clock() {
            @Override
            public ZoneOffset getZone() {
                return ZoneOffset.UTC;
            }

            @Override
            public Clock withZone(java.time.ZoneId zone) {
                return this;
            }

            @Override
            public Instant instant() {
                return currentTime.get();
            }
        };

        AppProperties properties = buildJwtAppProperties(
                toPem("PRIVATE KEY", primaryPair.getPrivate().getEncoded()),
                toPem("PUBLIC KEY", primaryPair.getPublic().getEncoded()),
                Map.of(),
                false
        );
        JwtKeyManager keyManager = new JwtKeyManager(properties, new MockEnvironment(), new DefaultResourceLoader());
        JwtTokenService tokenService = new JwtTokenService(properties, keyManager, mutableClock);

        UUID userId = UUID.randomUUID();
        UUID sessionFamilyId = UUID.randomUUID();
        User user = new User("donor.jwt@equimeal.lk", "$argon2id$redacted", UserRole.DONOR);
        ReflectionTestUtils.setField(user, "id", userId);

        JwtTokenService.IssuedAccessToken issued = tokenService.issueAccessToken(user, sessionFamilyId);
        Jwt decoded = tokenService.decodeAndValidate(issued.tokenValue());

        assertThat(decoded.getSubject()).isEqualTo(userId.toString());
        assertThat(decoded.getIssuer().toString()).isEqualTo("https://api.equimeal.lk");
        assertThat(decoded.getAudience()).containsExactly("equimeal-api");
        assertThat(decoded.getClaimAsString("role")).isEqualTo("DONOR");
        assertThat(decoded.getClaimAsString("sid")).isEqualTo(sessionFamilyId.toString());
        assertThat(decoded.getId()).isNotBlank();
        assertThat(decoded.getClaims()).doesNotContainKeys("password", "passwordHash", "phone", "addressLine", "refreshToken");

        // Tampered payload rejected
        String[] parts = issued.tokenValue().split("\\.");
        String alteredPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(parts[1].replace("DONOR", "ADMIN").getBytes());
        assertThatThrownBy(() -> tokenService.decodeAndValidate(parts[0] + "." + alteredPayload + "." + parts[2]))
                .isInstanceOf(JwtException.class);

        // Wrong signing key rejected
        SignedJWT foreignSigned = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("equimeal-rs256-v1").build(),
                new JWTClaimsSet.Builder()
                        .issuer("https://api.equimeal.lk")
                        .audience("equimeal-api")
                        .subject(userId.toString())
                        .jwtID(UUID.randomUUID().toString())
                        .issueTime(Date.from(currentTime.get()))
                        .expirationTime(Date.from(currentTime.get().plusSeconds(600)))
                        .claim("role", "DONOR")
                        .claim("sid", sessionFamilyId.toString())
                        .build()
        );
        foreignSigned.sign(new RSASSASigner((RSAPrivateKey) foreignPair.getPrivate()));
        assertThatThrownBy(() -> tokenService.decodeAndValidate(foreignSigned.serialize()))
                .isInstanceOf(JwtException.class);

        // Unsigned alg=none rejected
        PlainJWT unsignedJwt = new PlainJWT(new JWTClaimsSet.Builder()
                .issuer("https://api.equimeal.lk")
                .audience("equimeal-api")
                .subject(userId.toString())
                .claim("role", "ADMIN")
                .claim("sid", sessionFamilyId.toString())
                .build());
        assertThatThrownBy(() -> tokenService.decodeAndValidate(unsignedJwt.serialize()))
                .isInstanceOf(JwtException.class);

        // HS256 algorithm confusion using public key bytes rejected
        byte[] publicKeyBytes = primaryPair.getPublic().getEncoded();
        byte[] hmacSecret = new byte[Math.max(32, publicKeyBytes.length)];
        System.arraycopy(publicKeyBytes, 0, hmacSecret, 0, Math.min(publicKeyBytes.length, hmacSecret.length));
        SignedJWT hs256Confusion = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.HS256).build(),
                new JWTClaimsSet.Builder()
                        .issuer("https://api.equimeal.lk")
                        .audience("equimeal-api")
                        .subject(userId.toString())
                        .jwtID(UUID.randomUUID().toString())
                        .issueTime(Date.from(currentTime.get()))
                        .expirationTime(Date.from(currentTime.get().plusSeconds(600)))
                        .claim("role", "DONOR")
                        .claim("sid", sessionFamilyId.toString())
                        .build()
        );
        hs256Confusion.sign(new MACSigner(hmacSecret));
        assertThatThrownBy(() -> tokenService.decodeAndValidate(hs256Confusion.serialize()))
                .isInstanceOf(JwtException.class);

        // Wrong issuer / audience / missing sid rejected
        SignedJWT wrongIssuer = signWithKey(primaryPair, "https://wrong.example.com", "equimeal-api", sessionFamilyId.toString(), currentTime.get());
        SignedJWT wrongAudience = signWithKey(primaryPair, "https://api.equimeal.lk", "other-api", sessionFamilyId.toString(), currentTime.get());
        SignedJWT missingSid = signWithKey(primaryPair, "https://api.equimeal.lk", "equimeal-api", null, currentTime.get());

        assertThatThrownBy(() -> tokenService.decodeAndValidate(wrongIssuer.serialize())).isInstanceOf(JwtException.class);
        assertThatThrownBy(() -> tokenService.decodeAndValidate(wrongAudience.serialize())).isInstanceOf(JwtException.class);
        assertThatThrownBy(() -> tokenService.decodeAndValidate(missingSid.serialize())).isInstanceOf(JwtException.class);

        // Expired token past skew (900s + 30s skew) rejected
        currentTime.set(currentTime.get().plusSeconds(935));
        assertThatThrownBy(() -> tokenService.decodeAndValidate(issued.tokenValue()))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void supportsKeyRotationViaAdditionalPublicKeysAndRejectsUnsafeProductionConfig() throws Exception {
        KeyPair oldKey = generateRsaKeyPair(2048);
        KeyPair newKey = generateRsaKeyPair(2048);

        AppProperties oldProps = buildJwtAppProperties(
                toPem("PRIVATE KEY", oldKey.getPrivate().getEncoded()),
                toPem("PUBLIC KEY", oldKey.getPublic().getEncoded()),
                Map.of(),
                false
        );
        AppProperties rotatedProps = new AppProperties(
                "EquiMeal",
                "Equal Access. Better Nutrition.",
                "Test",
                new AppProperties.Cors(List.of("https://equimeal.lk")),
                new AppProperties.Security(
                        false,
                        "https://equimeal.lk",
                        new AppProperties.Jwt(
                                "https://api.equimeal.lk",
                                "equimeal-api",
                                "equimeal-rs256-v2",
                                toPem("PRIVATE KEY", newKey.getPrivate().getEncoded()),
                                toPem("PUBLIC KEY", newKey.getPublic().getEncoded()),
                                "",
                                "",
                                Map.of("equimeal-rs256-v1", toPem("PUBLIC KEY", oldKey.getPublic().getEncoded())),
                                false,
                                900L,
                                30L
                        ),
                        AppProperties.Session.defaults(),
                        AppProperties.Csrf.defaults(),
                        AppProperties.Argon2.defaults(),
                        AppProperties.RateLimit.defaults(),
                        24L,
                        30L
                ),
                new AppProperties.Email("resend", "no-reply@equimeal.lk", "EquiMeal", new AppProperties.Email.Resend("re_test_key", "https://api.resend.com", 5000))
        );

        JwtTokenService oldIssuer = new JwtTokenService(
                oldProps,
                new JwtKeyManager(oldProps, new MockEnvironment(), new DefaultResourceLoader())
        );
        JwtTokenService rotatedVerifier = new JwtTokenService(
                rotatedProps,
                new JwtKeyManager(rotatedProps, new MockEnvironment().withProperty("dummy", "1"), new DefaultResourceLoader())
        );

        User user = new User("rotate@equimeal.lk", "$argon2id$x", UserRole.BENEFICIARY);
        ReflectionTestUtils.setField(user, "id", UUID.randomUUID());
        JwtTokenService.IssuedAccessToken oldToken = oldIssuer.issueAccessToken(user, UUID.randomUUID());

        assertThat(rotatedVerifier.decodeAndValidate(oldToken.tokenValue()).getSubject())
                .isEqualTo(user.getId().toString());

        // Production fail-fast: ephemeral keys forbidden
        MockEnvironment prodEnv = new MockEnvironment();
        prodEnv.setActiveProfiles("prod");
        AppProperties insecureProdProps = buildJwtAppProperties("", "", Map.of(), true);
        assertThatThrownBy(() -> new JwtKeyManager(insecureProdProps, prodEnv, new DefaultResourceLoader()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Ephemeral JWT signing keys are forbidden");

        // Production fail-fast: missing private key forbidden
        AppProperties missingProdKey = buildJwtAppProperties("", "", Map.of(), false);
        assertThatThrownBy(() -> new JwtKeyManager(missingProdKey, prodEnv, new DefaultResourceLoader()))
                .isInstanceOf(IllegalStateException.class);
    }

    private static SignedJWT signWithKey(
            KeyPair keyPair,
            String issuer,
            String audience,
            String sid,
            Instant now
    ) throws Exception {
        JWTClaimsSet.Builder claims = new JWTClaimsSet.Builder()
                .issuer(issuer)
                .audience(audience)
                .subject(UUID.randomUUID().toString())
                .jwtID(UUID.randomUUID().toString())
                .issueTime(Date.from(now))
                .expirationTime(Date.from(now.plusSeconds(600)))
                .claim("role", "DONOR");
        if (sid != null) {
            claims.claim("sid", sid);
        }
        SignedJWT jwt = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("equimeal-rs256-v1").build(),
                claims.build()
        );
        jwt.sign(new RSASSASigner((RSAPrivateKey) keyPair.getPrivate()));
        return jwt;
    }

    private static AppProperties buildJwtAppProperties(
            String privatePem,
            String publicPem,
            Map<String, String> additionalKeys,
            boolean allowEphemeral
    ) {
        return new AppProperties(
                "EquiMeal",
                "Equal Access. Better Nutrition.",
                "Test",
                new AppProperties.Cors(List.of("https://equimeal.lk")),
                new AppProperties.Security(
                        false,
                        "https://equimeal.lk",
                        new AppProperties.Jwt(
                                "https://api.equimeal.lk",
                                "equimeal-api",
                                "equimeal-rs256-v1",
                                privatePem,
                                publicPem,
                                "",
                                "",
                                additionalKeys,
                                allowEphemeral,
                                900L,
                                30L
                        ),
                        AppProperties.Session.defaults(),
                        AppProperties.Csrf.defaults(),
                        AppProperties.Argon2.defaults(),
                        AppProperties.RateLimit.defaults(),
                        24L,
                        30L
                ),
                new AppProperties.Email("resend", "no-reply@equimeal.lk", "EquiMeal", new AppProperties.Email.Resend("re_test", "https://api.resend.com", 5000))
        );
    }

    private static KeyPair generateRsaKeyPair(int bits) throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(bits);
        return generator.generateKeyPair();
    }

    private static String toPem(String type, byte[] der) {
        return "-----BEGIN " + type + "-----\n"
                + Base64.getMimeEncoder(64, "\n".getBytes()).encodeToString(der)
                + "\n-----END " + type + "-----";
    }
}
