package com.equimeal.auth.controller;

import com.equimeal.auth.dto.AuthTokenResponse;
import com.equimeal.auth.dto.CsrfTokenResponse;
import com.equimeal.auth.dto.CurrentUserResponse;
import com.equimeal.auth.dto.ForgotPasswordRequest;
import com.equimeal.auth.dto.ForgotPasswordResponse;
import com.equimeal.auth.dto.LoginRequest;
import com.equimeal.auth.dto.RegisterRequest;
import com.equimeal.auth.dto.RegisterResponse;
import com.equimeal.auth.dto.ResendVerificationRequest;
import com.equimeal.auth.dto.ResendVerificationResponse;
import com.equimeal.auth.dto.ResetPasswordRequest;
import com.equimeal.auth.dto.ResetPasswordResponse;
import com.equimeal.auth.dto.VerifyEmailRequest;
import com.equimeal.auth.dto.VerifyEmailResponse;
import com.equimeal.auth.security.AuthCookieService;
import com.equimeal.auth.security.ClientIpResolver;
import com.equimeal.auth.security.EquiMealUserPrincipal;
import com.equimeal.auth.service.AuthLoginService;
import com.equimeal.auth.service.AuthRegistrationService;
import com.equimeal.auth.service.EmailVerificationService;
import com.equimeal.auth.service.PasswordResetService;
import com.equimeal.auth.service.RefreshTokenService;
import com.equimeal.common.exception.BusinessException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public and authenticated REST endpoints for account registration, email verification,
 * password reset, CSRF bootstrapping, JWT login, HttpOnly cookie refresh rotation, and session revocation.
 */
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Authentication, session management, email verification, and password reset endpoints")
public class AuthController {

    private final AuthRegistrationService authRegistrationService;
    private final AuthLoginService authLoginService;
    private final RefreshTokenService refreshTokenService;
    private final EmailVerificationService emailVerificationService;
    private final PasswordResetService passwordResetService;
    private final AuthCookieService authCookieService;
    private final ClientIpResolver clientIpResolver;

    public AuthController(
            AuthRegistrationService authRegistrationService,
            AuthLoginService authLoginService,
            RefreshTokenService refreshTokenService,
            EmailVerificationService emailVerificationService,
            PasswordResetService passwordResetService,
            AuthCookieService authCookieService,
            ClientIpResolver clientIpResolver
    ) {
        this.authRegistrationService = authRegistrationService;
        this.authLoginService = authLoginService;
        this.refreshTokenService = refreshTokenService;
        this.emailVerificationService = emailVerificationService;
        this.passwordResetService = passwordResetService;
        this.authCookieService = authCookieService;
        this.clientIpResolver = clientIpResolver;
    }

    @GetMapping("/csrf")
    @Operation(summary = "Acquire CSRF token for cookie-authenticated auth endpoints")
    public ResponseEntity<CsrfTokenResponse> getCsrfToken(CsrfToken csrfToken) {
        CsrfTokenResponse body = new CsrfTokenResponse(
                csrfToken.getToken(),
                csrfToken.getHeaderName(),
                csrfToken.getParameterName()
        );
        return ResponseEntity.ok()
                .headers(noStoreHeaders())
                .body(body);
    }

    @PostMapping("/register")
    @Operation(summary = "Submit public EquiMeal account registration")
    @ApiResponse(responseCode = "202", description = "Registration submission accepted for processing")
    public ResponseEntity<RegisterResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest httpRequest
    ) {
        RegisterResponse response = authRegistrationService.register(request, clientIpResolver.resolve(httpRequest));
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .headers(noStoreHeaders())
                .body(response);
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate credentials and issue RS256 access token + HttpOnly refresh cookie")
    public ResponseEntity<AuthTokenResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        AuthLoginService.LoginOutcome outcome = authLoginService.login(request, clientIpResolver.resolve(httpRequest));
        ResponseCookie refreshCookie = authCookieService.buildRefreshCookie(
                outcome.rawRefreshToken(),
                outcome.refreshCookieMaxAgeSeconds()
        );
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .headers(noStoreHeaders())
                .body(outcome.body());
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate refresh token cookie and issue a new RS256 access token")
    public ResponseEntity<AuthTokenResponse> refresh(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String rawRefreshToken = authCookieService.extractRefreshToken(httpRequest).orElse(null);
        try {
            AuthLoginService.LoginOutcome outcome =
                    authLoginService.refresh(rawRefreshToken, clientIpResolver.resolve(httpRequest));
            ResponseCookie replacementCookie = authCookieService.buildRefreshCookie(
                    outcome.rawRefreshToken(),
                    outcome.refreshCookieMaxAgeSeconds()
            );
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, replacementCookie.toString())
                    .headers(noStoreHeaders())
                    .body(outcome.body());
        } catch (BusinessException ex) {
            // Clear stale or potentially compromised refresh cookie on rejected refresh attempts.
            httpResponse.addHeader(HttpHeaders.SET_COOKIE, authCookieService.clearRefreshCookie().toString());
            throw ex;
        }
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke current refresh session and clear refresh cookie")
    public ResponseEntity<Void> logout(
            HttpServletRequest httpRequest,
            @AuthenticationPrincipal EquiMealUserPrincipal principal
    ) {
        String rawRefreshToken = authCookieService.extractRefreshToken(httpRequest).orElse(null);
        UUID sessionFamilyId = principal == null ? null : principal.sessionFamilyId();
        UUID userId = principal == null ? null : principal.userId();

        refreshTokenService.logoutCurrentSession(
                rawRefreshToken,
                sessionFamilyId,
                userId,
                clientIpResolver.resolve(httpRequest)
        );
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookieService.clearRefreshCookie().toString())
                .headers(noStoreHeaders())
                .build();
    }

    @PostMapping("/logout-all")
    @Operation(summary = "Revoke all active sessions belonging to the authenticated user")
    public ResponseEntity<Void> logoutAll(
            HttpServletRequest httpRequest,
            @AuthenticationPrincipal EquiMealUserPrincipal principal
    ) {
        refreshTokenService.logoutAllSessions(principal.userId(), clientIpResolver.resolve(httpRequest));
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookieService.clearRefreshCookie().toString())
                .headers(noStoreHeaders())
                .build();
    }

    @GetMapping("/me")
    @Operation(summary = "Fetch current authenticated user identity and verification/approval state")
    public ResponseEntity<CurrentUserResponse> currentUser(
            @AuthenticationPrincipal EquiMealUserPrincipal principal
    ) {
        CurrentUserResponse response = authLoginService.getCurrentUser(principal.userId());
        return ResponseEntity.ok()
                .headers(noStoreHeaders())
                .body(response);
    }

    @PostMapping("/verify-email")
    @Operation(summary = "Verify email ownership using a single-use verification token")
    public ResponseEntity<VerifyEmailResponse> verifyEmail(
            @Valid @RequestBody VerifyEmailRequest request,
            HttpServletRequest httpRequest
    ) {
        VerifyEmailResponse response = emailVerificationService.verifyEmail(
                request.token(),
                clientIpResolver.resolve(httpRequest)
        );
        return ResponseEntity.ok()
                .headers(noStoreHeaders())
                .body(response);
    }

    @PostMapping("/resend-verification")
    @Operation(summary = "Request a verification email resend with anti-enumeration and cooldown protections")
    public ResponseEntity<ResendVerificationResponse> resendVerification(
            @Valid @RequestBody ResendVerificationRequest request,
            HttpServletRequest httpRequest
    ) {
        emailVerificationService.resendVerificationEmail(
                request.email(),
                clientIpResolver.resolve(httpRequest)
        );
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .headers(noStoreHeaders())
                .body(ResendVerificationResponse.accepted());
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request a password reset email with anti-enumeration and cooldown protections")
    public ResponseEntity<ForgotPasswordResponse> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        passwordResetService.requestPasswordReset(
                request.email(),
                clientIpResolver.resolve(httpRequest)
        );
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .headers(noStoreHeaders())
                .body(ForgotPasswordResponse.accepted());
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset account password using a valid single-use reset token and revoke active sessions")
    public ResponseEntity<ResetPasswordResponse> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        ResetPasswordResponse response = passwordResetService.resetPassword(
                request.token(),
                request.newPassword(),
                clientIpResolver.resolve(httpRequest)
        );
        return ResponseEntity.ok()
                .headers(noStoreHeaders())
                .body(response);
    }

    private static HttpHeaders noStoreHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.CACHE_CONTROL, "no-store");
        headers.set(HttpHeaders.PRAGMA, "no-cache");
        return headers;
    }
}
