package com.equimeal.auth.security;

import com.equimeal.common.config.AppProperties;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKMatcher;
import com.nimbusds.jose.jwk.JWKSelector;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.security.interfaces.RSAPrivateCrtKey;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.InvalidKeySpecException;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.RSAPublicKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Component;

/**
 * Loads, validates, and serves RSA-2048+ signing and verification keys for JWT access tokens.
 * Production startup fails fast if external private keys, HTTPS cookie flags, or production email
 * configuration are missing, rather than silently generating fallback keys.
 */
@Component
public class JwtKeyManager {

    private static final Logger log = LoggerFactory.getLogger(JwtKeyManager.class);
    private static final int MIN_RSA_KEY_BITS = 2048;

    private final RSAKey activeSigningJwk;
    private final JWKSource<SecurityContext> signingJwkSource;
    private final JWKSource<SecurityContext> verificationJwkSource;

    public JwtKeyManager(
            AppProperties appProperties,
            Environment environment,
            ResourceLoader resourceLoader
    ) {
        AppProperties.Security security = appProperties.security();
        AppProperties.Jwt jwt = security.jwt();
        boolean isProd = Arrays.asList(environment.getActiveProfiles()).contains("prod");

        validateProductionPosture(isProd, security, appProperties.email(), jwt);

        KeyPair activeKeyPair = resolveActiveKeyPair(jwt, resourceLoader, isProd);
        this.activeSigningJwk = new RSAKey.Builder((RSAPublicKey) activeKeyPair.getPublic())
                .privateKey((RSAPrivateKey) activeKeyPair.getPrivate())
                .keyID(jwt.keyId())
                .build();

        this.signingJwkSource = new ImmutableJWKSet<>(new JWKSet(this.activeSigningJwk));

        List<JWK> verificationKeys = new ArrayList<>();
        verificationKeys.add(this.activeSigningJwk.toPublicJWK());
        for (Map.Entry<String, String> entry : jwt.additionalPublicKeys().entrySet()) {
            RSAPublicKey rotatedPublicKey = parseRsaPublicKey(entry.getValue());
            verifyKeySize(rotatedPublicKey, "additional public key '" + entry.getKey() + "'");
            verificationKeys.add(new RSAKey.Builder(rotatedPublicKey).keyID(entry.getKey()).build());
        }
        this.verificationJwkSource = new ImmutableJWKSet<>(new JWKSet(verificationKeys));
    }

    public String getActiveKeyId() {
        return activeSigningJwk.getKeyID();
    }

    public JWKSource<SecurityContext> getSigningJwkSource() {
        return signingJwkSource;
    }

    public JWKSource<SecurityContext> getVerificationJwkSource() {
        return verificationJwkSource;
    }

    public RSAPublicKey getActivePublicKey() {
        try {
            return activeSigningJwk.toRSAPublicKey();
        } catch (JOSEException ex) {
            throw new IllegalStateException("Failed to extract active RSA public key", ex);
        }
    }

    public JWKSet publicJwkSet() {
        try {
            List<JWK> keys = verificationJwkSource.get(new JWKSelector(new JWKMatcher.Builder().build()), null);
            return new JWKSet(keys);
        } catch (JOSEException ex) {
            throw new IllegalStateException("Failed to export public JWK set", ex);
        }
    }

    private static void validateProductionPosture(
            boolean isProd,
            AppProperties.Security security,
            AppProperties.Email email,
            AppProperties.Jwt jwt
    ) {
        if (!isProd) {
            return;
        }
        if (jwt.allowEphemeralDevKey()) {
            throw new IllegalStateException("Ephemeral JWT signing keys are forbidden in production.");
        }
        if (!hasText(jwt.privateKeyPem()) && !hasText(jwt.privateKeyLocation())) {
            throw new IllegalStateException("Production JWT private signing key must be externally configured.");
        }
        if (!security.session().cookieSecure() || !security.csrf().cookieSecure()) {
            throw new IllegalStateException("Production refresh and CSRF cookies must set Secure=true.");
        }
        if (!security.frontendBaseUrl().startsWith("https://")) {
            throw new IllegalStateException("Production FRONTEND_BASE_URL must use HTTPS.");
        }
        String provider = email.provider();
        if (!Set.of("resend", "smtp").contains(provider)) {
            throw new IllegalStateException("Production email delivery cannot use local noop adapter.");
        }
        if ("resend".equals(provider) && !hasText(email.resend().apiKey())) {
            throw new IllegalStateException("RESEND_API_KEY must be configured when EMAIL_PROVIDER=resend.");
        }
    }

    private KeyPair resolveActiveKeyPair(
            AppProperties.Jwt jwt,
            ResourceLoader resourceLoader,
            boolean isProd
    ) {
        String privatePem = loadPemContent(jwt.privateKeyPem(), jwt.privateKeyLocation(), resourceLoader);
        if (hasText(privatePem)) {
            RSAPrivateKey privateKey = parseRsaPrivateKey(privatePem);
            verifyKeySize(privateKey, "JWT RSA private key");

            String publicPem = loadPemContent(jwt.publicKeyPem(), jwt.publicKeyLocation(), resourceLoader);
            RSAPublicKey publicKey = hasText(publicPem)
                    ? parseRsaPublicKey(publicPem)
                    : derivePublicKeyFromPrivate(privateKey);
            verifyKeySize(publicKey, "JWT RSA public key");

            if (!publicKey.getModulus().equals(privateKey.getModulus())) {
                throw new IllegalStateException("Configured JWT public key does not match the private signing key.");
            }
            return new KeyPair(publicKey, privateKey);
        }

        if (isProd || !jwt.allowEphemeralDevKey()) {
            throw new IllegalStateException("JWT RSA private signing key is required when ephemeral dev keys are disabled.");
        }

        log.info("Generating ephemeral RSA-2048 JWT signing key pair for non-production runtime (kid={}).", jwt.keyId());
        return generateEphemeralRsa2048KeyPair();
    }

    private static String loadPemContent(String inlinePem, String location, ResourceLoader resourceLoader) {
        if (hasText(inlinePem)) {
            return inlinePem.replace("\\n", "\n").trim();
        }
        if (!hasText(location)) {
            return null;
        }
        try {
            Resource resource = resourceLoader.getResource(location.trim());
            if (!resource.exists()) {
                throw new IllegalStateException("Configured key resource does not exist: " + location);
            }
            return new String(resource.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to read PEM key from configured location.", ex);
        }
    }

    private static RSAPrivateKey parseRsaPrivateKey(String pem) {
        try {
            byte[] der = decodePem(pem, "PRIVATE KEY");
            KeyFactory keyFactory = KeyFactory.getInstance("RSA");
            return (RSAPrivateKey) keyFactory.generatePrivate(new PKCS8EncodedKeySpec(der));
        } catch (NoSuchAlgorithmException | InvalidKeySpecException | IllegalArgumentException ex) {
            throw new IllegalStateException("Invalid PKCS#8 RSA private key PEM.", ex);
        }
    }

    private static RSAPublicKey parseRsaPublicKey(String pem) {
        try {
            byte[] der = decodePem(pem, "PUBLIC KEY");
            KeyFactory keyFactory = KeyFactory.getInstance("RSA");
            return (RSAPublicKey) keyFactory.generatePublic(new X509EncodedKeySpec(der));
        } catch (NoSuchAlgorithmException | InvalidKeySpecException | IllegalArgumentException ex) {
            throw new IllegalStateException("Invalid X.509 RSA public key PEM.", ex);
        }
    }

    private static RSAPublicKey derivePublicKeyFromPrivate(RSAPrivateKey privateKey) {
        if (privateKey instanceof RSAPrivateCrtKey crtKey) {
            try {
                RSAPublicKeySpec spec = new RSAPublicKeySpec(crtKey.getModulus(), crtKey.getPublicExponent());
                return (RSAPublicKey) KeyFactory.getInstance("RSA").generatePublic(spec);
            } catch (NoSuchAlgorithmException | InvalidKeySpecException ex) {
                throw new IllegalStateException("Failed to derive RSA public key from CRT private key.", ex);
            }
        }
        throw new IllegalStateException("JWT RSA public key must be explicitly configured for non-CRT private keys.");
    }

    private static byte[] decodePem(String pem, String expectedType) {
        String normalized = pem
                .replace("-----BEGIN " + expectedType + "-----", "")
                .replace("-----END " + expectedType + "-----", "")
                .replaceAll("\\s+", "");
        return Base64.getDecoder().decode(normalized);
    }

    private static void verifyKeySize(java.security.interfaces.RSAKey key, String label) {
        int bitLength = key.getModulus().bitLength();
        if (bitLength < MIN_RSA_KEY_BITS) {
            throw new IllegalStateException(
                    label + " must be at least " + MIN_RSA_KEY_BITS + " bits (found " + bitLength + ")."
            );
        }
    }

    private static KeyPair generateEphemeralRsa2048KeyPair() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(MIN_RSA_KEY_BITS);
            return generator.generateKeyPair();
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("RSA KeyPairGenerator unavailable.", ex);
        }
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
