package com.equimeal.auth.security;

import com.equimeal.auth.dto.LoginFoundationResult;
import com.equimeal.auth.exception.AccountLifecycleException;
import com.equimeal.auth.repository.RefreshTokenRepository;
import com.equimeal.auth.service.AccountLifecyclePolicy;
import com.equimeal.user.entity.User;
import com.equimeal.user.repository.UserRepository;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Component;

/**
 * Resolves live account state and active refresh-family validity for every authenticated JWT request,
 * ensuring logout, logout-all, suspension, deactivation, and role changes take immediate effect.
 */
@Component
public class SessionAwareJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AccountLifecyclePolicy accountLifecyclePolicy;
    private final Clock clock;

    @Autowired
    public SessionAwareJwtAuthenticationConverter(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            AccountLifecyclePolicy accountLifecyclePolicy
    ) {
        this(userRepository, refreshTokenRepository, accountLifecyclePolicy, Clock.systemUTC());
    }

    public SessionAwareJwtAuthenticationConverter(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            AccountLifecyclePolicy accountLifecyclePolicy,
            Clock clock
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.accountLifecyclePolicy = accountLifecyclePolicy;
        this.clock = clock;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        UUID userId = parseUuidClaim(jwt.getSubject(), "sub");
        UUID sessionFamilyId = parseUuidClaim(jwt.getClaimAsString("sid"), "sid");
        String tokenRole = jwt.getClaimAsString("role");

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new InvalidBearerTokenException("Authenticated user account was not found."));

        if (tokenRole == null || !user.getRole().name().equals(tokenRole)) {
            throw new InvalidBearerTokenException("Session role is no longer valid. Please sign in again.");
        }

        LoginFoundationResult lifecycleState;
        try {
            lifecycleState = accountLifecyclePolicy.evaluateForLogin(user);
        } catch (AccountLifecycleException ex) {
            throw new InsufficientAuthenticationException(ex.getMessage(), ex);
        }

        boolean sessionActive = refreshTokenRepository.existsByTokenFamilyIdAndRevokedAtIsNullAndExpiresAtAfter(
                sessionFamilyId,
                clock.instant()
        );
        if (!sessionActive) {
            throw new InvalidBearerTokenException("Authentication session has been revoked or expired.");
        }

        EquiMealUserPrincipal principal = new EquiMealUserPrincipal(
                lifecycleState.userId(),
                lifecycleState.email(),
                lifecycleState.role(),
                lifecycleState.status(),
                lifecycleState.emailVerified(),
                lifecycleState.operationalApprovalStatus(),
                lifecycleState.operationallyApproved(),
                sessionFamilyId
        );

        return new UsernamePasswordAuthenticationToken(
                principal,
                jwt,
                List.of(new SimpleGrantedAuthority("ROLE_" + lifecycleState.role().name()))
        );
    }

    private static UUID parseUuidClaim(String raw, String claimName) {
        try {
            return UUID.fromString(raw);
        } catch (Exception ex) {
            throw new InvalidBearerTokenException("Invalid or missing JWT claim: " + claimName);
        }
    }
}
