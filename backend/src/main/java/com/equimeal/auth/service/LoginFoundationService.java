package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.dto.LoginCredentialsCommand;
import com.equimeal.auth.dto.LoginFoundationResult;
import com.equimeal.auth.exception.AccountLifecycleException;
import com.equimeal.auth.exception.InvalidCredentialsException;
import com.equimeal.auth.security.Argon2ConcurrencyGuard;
import com.equimeal.user.entity.User;
import com.equimeal.user.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Verifies Argon2id credentials first (with constant-time dummy verification for unknown emails
 * and concurrency bulkhead bounds) and enforces account lifecycle status before issuing sessions.
 */
@Service
public class LoginFoundationService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Argon2ConcurrencyGuard argon2ConcurrencyGuard;
    private final AccountLifecyclePolicy accountLifecyclePolicy;
    private final AuditService auditService;
    private String dummyPasswordHash;

    public LoginFoundationService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            Argon2ConcurrencyGuard argon2ConcurrencyGuard,
            AccountLifecyclePolicy accountLifecyclePolicy,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.argon2ConcurrencyGuard = argon2ConcurrencyGuard;
        this.accountLifecyclePolicy = accountLifecyclePolicy;
        this.auditService = auditService;
    }

    @PostConstruct
    void initDummyHash() {
        byte[] randomBytes = new byte[24];
        SECURE_RANDOM.nextBytes(randomBytes);
        String ephemeralSecret = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
        this.dummyPasswordHash = passwordEncoder.encode(ephemeralSecret);
    }

    public LoginFoundationResult authenticateCredentials(LoginCredentialsCommand command) {
        if (command == null
                || command.email() == null
                || command.email().isBlank()
                || command.rawPassword() == null
                || command.rawPassword().isEmpty()) {
            verifyDummyTiming(command == null ? null : command.rawPassword());
            auditService.recordIndependentEvent(
                    null,
                    "AUTH_LOGIN_FAILED",
                    "AUTH",
                    null,
                    Map.of("reason", "MALFORMED_CREDENTIALS"),
                    command == null ? null : command.ipAddress()
            );
            throw new InvalidCredentialsException();
        }

        String normalizedEmail = command.email().trim().toLowerCase(Locale.ROOT);
        String emailHashPrefix = AuditService.hashIdentifierPrefix(normalizedEmail);

        Optional<User> userOptional = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (userOptional.isEmpty()) {
            verifyDummyTiming(command.rawPassword());
            auditService.recordIndependentEvent(
                    null,
                    "AUTH_LOGIN_FAILED",
                    "AUTH",
                    null,
                    Map.of("reason", "UNKNOWN_EMAIL", "emailHashPrefix", emailHashPrefix),
                    command.ipAddress()
            );
            throw new InvalidCredentialsException();
        }

        User user = userOptional.get();
        // Verify password hash before checking lifecycle status to prevent unauthorized status discovery.
        boolean passwordMatches = argon2ConcurrencyGuard.execute(
                () -> passwordEncoder.matches(command.rawPassword(), user.getPasswordHash())
        );
        if (!passwordMatches) {
            auditService.recordIndependentEvent(
                    null,
                    "AUTH_LOGIN_FAILED",
                    "USER",
                    user.getId(),
                    Map.of("reason", "BAD_CREDENTIALS", "emailHashPrefix", emailHashPrefix),
                    command.ipAddress()
            );
            throw new InvalidCredentialsException();
        }

        try {
            LoginFoundationResult result = accountLifecyclePolicy.evaluateForLogin(user);
            auditService.recordIndependentEvent(
                    user.getId(),
                    "AUTH_LOGIN_SUCCEEDED",
                    "USER",
                    user.getId(),
                    Map.of(
                            "role", result.role().name(),
                            "operationallyApproved", result.operationallyApproved(),
                            "approvalStatus", result.operationalApprovalStatus().name()
                    ),
                    command.ipAddress()
            );
            return result;
        } catch (AccountLifecycleException ex) {
            auditService.recordIndependentEvent(
                    null,
                    "AUTH_LOGIN_DENIED",
                    "USER",
                    user.getId(),
                    Map.of("reason", ex.getCode(), "emailHashPrefix", emailHashPrefix),
                    command.ipAddress()
            );
            throw ex;
        }
    }

    private void verifyDummyTiming(String rawPassword) {
        if (dummyPasswordHash == null) {
            initDummyHash();
        }
        String candidate = (rawPassword == null || rawPassword.isEmpty()) ? "dummy-candidate-input" : rawPassword;
        argon2ConcurrencyGuard.execute(() -> passwordEncoder.matches(candidate, dummyPasswordHash));
    }
}
