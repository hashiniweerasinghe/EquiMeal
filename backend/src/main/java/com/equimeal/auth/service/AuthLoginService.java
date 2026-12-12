package com.equimeal.auth.service;

import com.equimeal.auth.dto.AuthTokenResponse;
import com.equimeal.auth.dto.CurrentUserResponse;
import com.equimeal.auth.dto.LoginCredentialsCommand;
import com.equimeal.auth.dto.LoginFoundationResult;
import com.equimeal.auth.dto.LoginRequest;
import com.equimeal.auth.security.AuthRateLimiter;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.UserProfile;
import com.equimeal.user.repository.UserProfileRepository;
import com.equimeal.user.repository.UserRepository;
import java.time.Clock;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Coordinates public login rate limiting, credential verification, session issuance,
 * and authenticated profile retrieval.
 */
@Service
public class AuthLoginService {

    private final AuthRateLimiter authRateLimiter;
    private final LoginFoundationService loginFoundationService;
    private final RefreshTokenService refreshTokenService;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final AccountLifecyclePolicy accountLifecyclePolicy;
    private final Clock clock;

    @Autowired
    public AuthLoginService(
            AuthRateLimiter authRateLimiter,
            LoginFoundationService loginFoundationService,
            RefreshTokenService refreshTokenService,
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            AccountLifecyclePolicy accountLifecyclePolicy
    ) {
        this(
                authRateLimiter,
                loginFoundationService,
                refreshTokenService,
                userRepository,
                userProfileRepository,
                accountLifecyclePolicy,
                Clock.systemUTC()
        );
    }

    public AuthLoginService(
            AuthRateLimiter authRateLimiter,
            LoginFoundationService loginFoundationService,
            RefreshTokenService refreshTokenService,
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            AccountLifecyclePolicy accountLifecyclePolicy,
            Clock clock
    ) {
        this.authRateLimiter = authRateLimiter;
        this.loginFoundationService = loginFoundationService;
        this.refreshTokenService = refreshTokenService;
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.accountLifecyclePolicy = accountLifecyclePolicy;
        this.clock = clock;
    }

    public LoginOutcome login(LoginRequest request, String clientIp) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        authRateLimiter.checkLogin(clientIp, normalizedEmail);

        LoginFoundationResult verified = loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand(normalizedEmail, request.password(), clientIp)
        );

        RefreshTokenService.IssuedSession session = refreshTokenService.issueInitialSession(verified.userId());
        User user = userRepository.findById(verified.userId())
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found"));
        CurrentUserResponse currentUser = buildCurrentUserResponse(user, verified);
        AuthTokenResponse body = AuthTokenResponse.bearer(
                session.accessToken().tokenValue(),
                session.accessToken().expiresAt(),
                session.accessToken().expiresInSeconds(),
                currentUser
        );
        return new LoginOutcome(body, session.rawRefreshToken(), session.refreshMaxAgeSeconds());
    }

    public LoginOutcome refresh(String rawRefreshToken, String clientIp) {
        authRateLimiter.checkRefresh(clientIp);
        RefreshTokenService.RotatedSessionResult rotated = refreshTokenService.rotateRefreshToken(rawRefreshToken, clientIp);
        User user = userRepository.findById(rotated.userState().userId())
                .orElseThrow(() -> new IllegalStateException("Refreshed user not found"));

        CurrentUserResponse currentUser = buildCurrentUserResponse(user, rotated.userState());
        AuthTokenResponse body = AuthTokenResponse.bearer(
                rotated.accessToken().tokenValue(),
                rotated.accessToken().expiresAt(),
                rotated.accessToken().expiresInSeconds(),
                currentUser
        );
        return new LoginOutcome(body, rotated.rawRefreshToken(), rotated.refreshMaxAgeSeconds());
    }

    @Transactional(readOnly = true)
    public CurrentUserResponse getCurrentUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found"));
        LoginFoundationResult lifecycleState = accountLifecyclePolicy.evaluateForLogin(user);
        return buildCurrentUserResponse(user, lifecycleState);
    }

    private CurrentUserResponse buildCurrentUserResponse(User user, LoginFoundationResult state) {
        String fullName = userProfileRepository.findById(user.getId())
                .map(UserProfile::getFullName)
                .orElse("");
        return CurrentUserResponse.from(
                user.getId(),
                user.getEmail(),
                fullName,
                state.role(),
                state.status(),
                state.emailVerified(),
                state.operationalApprovalStatus(),
                state.operationallyApproved(),
                user.getPreferredLocale()
        );
    }

    public record LoginOutcome(
            AuthTokenResponse body,
            String rawRefreshToken,
            long refreshCookieMaxAgeSeconds
    ) {}
}
