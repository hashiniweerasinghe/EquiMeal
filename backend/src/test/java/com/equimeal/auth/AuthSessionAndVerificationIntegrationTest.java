package com.equimeal.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.equimeal.audit.repository.AuditLogRepository;
import com.equimeal.auth.dto.LoginFoundationResult;
import com.equimeal.auth.entity.RefreshToken;
import com.equimeal.auth.entity.UserSecurityToken;
import com.equimeal.auth.exception.AccountLifecycleException;
import com.equimeal.auth.repository.RefreshTokenRepository;
import com.equimeal.auth.repository.UserSecurityTokenRepository;
import com.equimeal.auth.security.AuthCookieService;
import com.equimeal.auth.security.SecurityTokenGenerator;
import com.equimeal.auth.service.AccountLifecyclePolicy;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.SecurityTokenType;
import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.notification.email.EmailDeliveryException;
import com.equimeal.notification.email.EmailMessage;
import com.equimeal.notification.email.EmailSender;
import com.equimeal.reference.entity.District;
import com.equimeal.reference.repository.DistrictRepository;
import com.equimeal.user.entity.NgoProfile;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.VolunteerProfile;
import com.equimeal.user.repository.NgoProfileRepository;
import com.equimeal.user.repository.UserRepository;
import com.equimeal.user.repository.VolunteerProfileRepository;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@Testcontainers
@Import(AuthSessionAndVerificationIntegrationTest.EmailTestConfig.class)
@TestPropertySource(properties = {
        "app.security.jwt.allow-ephemeral-dev-key=true",
        "app.security.session.cookie-secure=false",
        "app.security.csrf.cookie-secure=false",
        "app.email.provider=noop",
        "app.security.rate-limit.window-seconds=120",
        "app.security.rate-limit.max-register-attempts-per-ip=100",
        "app.security.rate-limit.max-login-attempts-per-ip=100",
        "app.security.rate-limit.max-login-attempts-per-email=4",
        "app.security.rate-limit.max-refresh-attempts-per-ip=100",
        "app.security.rate-limit.max-verify-attempts-per-ip=100",
        "app.security.rate-limit.max-resend-attempts-per-ip=100",
        "app.security.rate-limit.resend-cooldown-seconds=60"
})
class AuthSessionAndVerificationIntegrationTest {

    private static final Pattern TOKEN_FRAGMENT_PATTERN = Pattern.compile("/verify-email#token=([A-Za-z0-9_-]+)");

    @TestConfiguration
    static class EmailTestConfig {
        @Bean
        @Primary
        CapturingEmailSender capturingEmailSender() {
            return new CapturingEmailSender();
        }
    }

    static class CapturingEmailSender implements EmailSender {
        final List<EmailMessage> sentMessages = new CopyOnWriteArrayList<>();
        final AtomicBoolean failNext = new AtomicBoolean(false);

        @Override
        public void send(EmailMessage message) {
            if (failNext.getAndSet(false)) {
                throw new EmailDeliveryException("Simulated SMTP outage");
            }
            sentMessages.add(message);
        }

        void clear() {
            sentMessages.clear();
            failNext.set(false);
        }

        String latestTokenFor(String email) {
            return sentMessages.stream()
                    .filter(m -> email.equalsIgnoreCase(m.to()))
                    .reduce((first, second) -> second)
                    .map(m -> {
                        Matcher matcher = TOKEN_FRAGMENT_PATTERN.matcher(m.htmlBody());
                        if (!matcher.find()) {
                            throw new IllegalStateException("Token fragment missing in email");
                        }
                        return matcher.group(1);
                    })
                    .orElseThrow(() -> new IllegalStateException("No captured email for " + email));
        }
    }

    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16.8-alpine");

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private CapturingEmailSender emailSender;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DistrictRepository districtRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NgoProfileRepository ngoProfileRepository;

    @Autowired
    private VolunteerProfileRepository volunteerProfileRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private UserSecurityTokenRepository userSecurityTokenRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private AuthCookieService authCookieService;

    @Autowired
    private AccountLifecyclePolicy accountLifecyclePolicy;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private MockMvc mockMvc;
    private Short colomboId;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
        District colombo = districtRepository.findByCode("LK-11").orElseThrow();
        colomboId = colombo.getId();
        emailSender.clear();
    }

    @Test
    void fullAuthSessionFlowVerificationLoginRefreshReplayLogoutAndMe() throws Exception {
        String email = "flow.donor@equimeal.lk";
        String password = "CeylonNutritionShare2026";
        registerDonor(email, password, "Amaya Perera");

        // Post-commit email sent with single-use fragment token; hash stored in DB
        String verificationToken = emailSender.latestTokenFor(email);
        User pendingUser = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(pendingUser.isEmailVerified()).isFalse();
        assertThat(pendingUser.getStatus()).isEqualTo(AccountStatus.PENDING_VERIFICATION);

        // GET verify-email not allowed (no link scanner auto-consume)
        mockMvc.perform(get("/api/v1/auth/verify-email"))
                .andExpect(status().isUnauthorized());

        // Login rejected before email verification
        CsrfBundle csrf = fetchCsrf();
        mockMvc.perform(post("/api/v1/auth/login")
                        .cookie(csrf.cookie())
                        .header(csrf.headerName(), csrf.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, password)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("EMAIL_NOT_VERIFIED"));

        // Verify email via POST (single-use atomic check; no tokens auto-issued)
        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + verificationToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VERIFIED"))
                .andExpect(jsonPath("$.accountStatus").value("ACTIVE"))
                .andExpect(jsonPath("$.accessToken").doesNotExist())
                .andExpect(header().doesNotExist("Set-Cookie"));

        // Reusing verification token rejected
        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + verificationToken + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VERIFICATION_TOKEN_USED"));

        // Missing or invalid CSRF on login rejected
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_TOKEN_INVALID"));

        // Untrusted Origin rejected cleanly
        mockMvc.perform(post("/api/v1/auth/login")
                        .header("Origin", "https://evil.example.com")
                        .cookie(csrf.cookie())
                        .header(csrf.headerName(), csrf.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("UNTRUSTED_ORIGIN"));

        // Login succeeds with valid CSRF & trusted origin
        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .header("Origin", "http://localhost:3000")
                        .cookie(csrf.cookie())
                        .header(csrf.headerName(), csrf.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", Matchers.containsString("no-store")))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.firstName").value("Amaya"))
                .andExpect(jsonPath("$.user.lastName").value("Perera"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andReturn();

        Cookie refreshCookie1 = loginResult.getResponse().getCookie(authCookieService.getRefreshCookieName());
        assertThat(refreshCookie1).isNotNull();
        assertThat(refreshCookie1.isHttpOnly()).isTrue();
        assertThat(refreshCookie1.getPath()).isEqualTo("/api/v1/auth");
        String setCookieHeader = loginResult.getResponse().getHeader("Set-Cookie");
        assertThat(setCookieHeader).contains("HttpOnly").contains("SameSite=Lax").contains("Path=/api/v1/auth");

        // DB stores SHA-256 hash only, never raw token
        String expectedHash1 = SecurityTokenGenerator.sha256Hex(refreshCookie1.getValue());
        RefreshToken stored1 = refreshTokenRepository.findByTokenHash(expectedHash1).orElseThrow();
        assertThat(stored1.getTokenHash()).isEqualTo(expectedHash1).isNotEqualTo(refreshCookie1.getValue());

        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String accessToken1 = loginJson.get("accessToken").asString();

        // /me requires bearer token and returns current user
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + accessToken1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("DONOR"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.emailVerified").value(true));

        // Rotate refresh token
        MvcResult refreshResult = mockMvc.perform(post("/api/v1/auth/refresh")
                        .header("Origin", "http://localhost:3000")
                        .cookie(csrf.cookie(), refreshCookie1)
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andReturn();

        Cookie refreshCookie2 = refreshResult.getResponse().getCookie(authCookieService.getRefreshCookieName());
        assertThat(refreshCookie2).isNotNull();
        assertThat(refreshCookie2.getValue()).isNotEqualTo(refreshCookie1.getValue());
        String accessToken2 = objectMapper.readTree(refreshResult.getResponse().getContentAsString())
                .get("accessToken").asString();

        // Replay detection: presenting old refreshCookie1 revokes entire family and clears cookie
        MvcResult replayResult = mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(csrf.cookie(), refreshCookie1)
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("REFRESH_TOKEN_REUSE_DETECTED"))
                .andReturn();
        assertThat(replayResult.getResponse().getHeader("Set-Cookie")).contains("Max-Age=0");

        // Family revocation survives exception rollback: refreshCookie2 AND accessToken2 are both rejected immediately!
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(csrf.cookie(), refreshCookie2)
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("REFRESH_TOKEN_REUSE_DETECTED"));

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + accessToken2))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void supportsLogoutLogoutAllCrossUserIsolationAndImmediateSuspensionEnforcement() throws Exception {
        String userAEmail = "session.usera@equimeal.lk";
        String userBEmail = "session.userb@equimeal.lk";
        String pass = "SharedStrongPassphrase2026";
        registerAndVerifyDonor(userAEmail, pass, "User Alpha");
        registerAndVerifyDonor(userBEmail, pass, "User Beta");

        CsrfBundle csrf = fetchCsrf();
        SessionPair userASession1 = signIn(userAEmail, pass, csrf);
        SessionPair userASession2 = signIn(userAEmail, pass, csrf);
        SessionPair userBSession = signIn(userBEmail, pass, csrf);

        // Logout single session + idempotent repeat
        MvcResult logoutRes = mockMvc.perform(post("/api/v1/auth/logout")
                        .cookie(csrf.cookie(), userASession1.refreshCookie())
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isNoContent())
                .andReturn();
        assertThat(logoutRes.getResponse().getHeader("Set-Cookie")).contains("Max-Age=0");

        mockMvc.perform(post("/api/v1/auth/logout")
                        .cookie(csrf.cookie(), userASession1.refreshCookie())
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isNoContent());

        // Logged-out session access token is immediately rejected
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + userASession1.accessToken()))
                .andExpect(status().isUnauthorized());

        // Session 2 still works before logout-all
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + userASession2.accessToken()))
                .andExpect(status().isOk());

        // Logout-all revokes all remaining sessions for User A but leaves User B untouched
        mockMvc.perform(post("/api/v1/auth/logout-all")
                        .header("Authorization", "Bearer " + userASession2.accessToken())
                        .cookie(csrf.cookie(), userASession2.refreshCookie())
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + userASession2.accessToken()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(csrf.cookie(), userASession2.refreshCookie())
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isUnauthorized());

        // User B remains active & valid
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + userBSession.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(userBEmail));

        // Suspending User B immediately invalidates User B's unexpired bearer token
        User userB = userRepository.findByEmailIgnoreCase(userBEmail).orElseThrow();
        userB.setStatus(AccountStatus.SUSPENDED);
        userRepository.saveAndFlush(userB);

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + userBSession.accessToken()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void enforcesConcurrentRefreshConcurrencyVerificationConcurrencyAndRollbackEmailIsolation() throws Exception {
        // 1. NGO conflict rollback sends ZERO email
        String firstNgoEmail = "ngo.rollback1@equimeal.lk";
        registerNgo(firstNgoEmail, "ngo rollback passphrase 2026", "First Care", "REG-ROLLBACK-99");
        assertThat(emailSender.sentMessages).anyMatch(m -> firstNgoEmail.equals(m.to()));

        String secondNgoEmail = "ngo.rollback2@equimeal.lk";
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "ngo rollback passphrase 2026",
                                  "fullName": "Rollback Test",
                                  "role": "NGO",
                                  "districtId": %d,
                                  "ngoProfile": {
                                    "organizationName": "Second Care",
                                    "registrationNumber": "REG-ROLLBACK-99",
                                    "ngoType": "CHARITY"
                                  }
                                }
                                """.formatted(secondNgoEmail, colomboId)))
                .andExpect(status().isConflict());
        assertThat(emailSender.sentMessages).noneMatch(m -> secondNgoEmail.equals(m.to()));

        // 2. Concurrent verification token consumption allows only one winner
        String raceEmail = "verify.race@equimeal.lk";
        registerDonor(raceEmail, "concurrent verify passphrase 26", "Race User");
        String raceToken = emailSender.latestTokenFor(raceEmail);

        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Callable<Integer> verifyCall = () -> mockMvc.perform(post("/api/v1/auth/verify-email")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"token\":\"" + raceToken + "\"}"))
                    .andReturn()
                    .getResponse()
                    .getStatus();
            List<Future<Integer>> results = pool.invokeAll(List.of(verifyCall, verifyCall));
            List<Integer> statuses = List.of(results.get(0).get(), results.get(1).get());
            assertThat(statuses).containsExactlyInAnyOrder(200, 400);
        }

        // 3. Concurrent refresh serializes via row lock and never creates two active replacement tokens
        CsrfBundle csrf = fetchCsrf();
        SessionPair initialSession = signIn(raceEmail, "concurrent verify passphrase 26", csrf);
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Callable<Integer> refreshCall = () -> mockMvc.perform(post("/api/v1/auth/refresh")
                            .cookie(csrf.cookie(), initialSession.refreshCookie())
                            .header(csrf.headerName(), csrf.token()))
                    .andReturn()
                    .getResponse()
                    .getStatus();
            List<Future<Integer>> results = pool.invokeAll(List.of(refreshCall, refreshCall));
            List<Integer> statuses = List.of(results.get(0).get(), results.get(1).get());
            assertThat(statuses).containsExactlyInAnyOrder(200, 401);
        }
    }

    @Test
    void enforcesResendAntiEnumerationCooldownFailureRecoveryAndPendingNgoVolunteerApproval() throws Exception {
        // Resend anti-enumeration for unknown email
        mockMvc.perform(post("/api/v1/auth/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"nobody.exists@equimeal.lk\"}"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));
        assertThat(emailSender.sentMessages).noneMatch(m -> "nobody.exists@equimeal.lk".equals(m.to()));

        // Pending NGO email verification activates user status while keeping NGO verification PENDING
        String ngoEmail = "ngo.pending.check@equimeal.lk";
        registerNgo(ngoEmail, "ngo pending approval pass 26", "Pending Relief NGO", "NGO-PEND-888");
        String firstNgoToken = emailSender.latestTokenFor(ngoEmail);

        // Within 60s cooldown -> resend suppressed cleanly with uniform 202
        int countBeforeCooldown = emailSender.sentMessages.size();
        mockMvc.perform(post("/api/v1/auth/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + ngoEmail + "\"}"))
                .andExpect(status().isAccepted());
        assertThat(emailSender.sentMessages).hasSize(countBeforeCooldown);

        // Age token past cooldown to simulate resend & failure recovery
        User ngoAged = userRepository.findByEmailIgnoreCase(ngoEmail).orElseThrow();
        jdbcTemplate.update(
                "UPDATE user_security_tokens SET created_at = NOW() - INTERVAL '5 minutes' WHERE user_id = ?",
                ngoAged.getId()
        );

        // Simulate email failure on resend -> logs failure audit, does not verify user
        emailSender.failNext.set(true);
        mockMvc.perform(post("/api/v1/auth/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + ngoEmail + "\"}"))
                .andExpect(status().isAccepted());
        assertThat(auditLogRepository.findAll())
                .anyMatch(a -> "AUTH_VERIFICATION_EMAIL_FAILED".equals(a.getAction()));

        // Recover via subsequent resend once provider works
        jdbcTemplate.update(
                "UPDATE user_security_tokens SET created_at = NOW() - INTERVAL '5 minutes' WHERE user_id = ?",
                ngoAged.getId()
        );
        mockMvc.perform(post("/api/v1/auth/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + ngoEmail + "\"}"))
                .andExpect(status().isAccepted());
        String recoveredToken = emailSender.latestTokenFor(ngoEmail);

        // Superseded first token is now rejected
        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + firstNgoToken + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VERIFICATION_TOKEN_USED"));

        // Verify with recovered token -> email verified, NGO admin approval stays PENDING
        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + recoveredToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountStatus").value("ACTIVE"))
                .andExpect(jsonPath("$.approvalStatus").value("PENDING"))
                .andExpect(jsonPath("$.adminApprovalRequired").value(true));

        NgoProfile ngoProfile = ngoProfileRepository.findById(
                userRepository.findByEmailIgnoreCase(ngoEmail).orElseThrow().getId()
        ).orElseThrow();
        assertThat(ngoProfile.getVerificationStatus()).isEqualTo(VerificationStatus.PENDING);

        // Resending for already-verified email returns 202 without sending email
        int countAfterVerify = emailSender.sentMessages.size();
        mockMvc.perform(post("/api/v1/auth/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + ngoEmail + "\"}"))
                .andExpect(status().isAccepted());
        assertThat(emailSender.sentMessages).hasSize(countAfterVerify);

        // Pending NGO can check /me showing operationallyApproved=false, but operational gate blocks access
        CsrfBundle csrf = fetchCsrf();
        SessionPair ngoSession = signIn(ngoEmail, "ngo pending approval pass 26", csrf);
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + ngoSession.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.operationallyApproved").value(false))
                .andExpect(jsonPath("$.approvalStatus").value("PENDING"));

        User ngoEntity = userRepository.findByEmailIgnoreCase(ngoEmail).orElseThrow();
        LoginFoundationResult ngoState = accountLifecyclePolicy.evaluateForLogin(ngoEntity);
        assertThatThrownBy(() -> accountLifecyclePolicy.assertOperationallyApproved(ngoState))
                .isInstanceOf(AccountLifecycleException.class)
                .satisfies(ex -> assertThat(((AccountLifecycleException) ex).getCode()).isEqualTo("ADMIN_APPROVAL_REQUIRED"));

        // Volunteer verification also keeps volunteer_profiles PENDING
        String volEmail = "vol.pending.check@equimeal.lk";
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "volunteer pending pass 2026",
                                  "fullName": "Dilshan Silva",
                                  "role": "VOLUNTEER",
                                  "districtId": %d
                                }
                                """.formatted(volEmail, colomboId)))
                .andExpect(status().isAccepted());
        String volToken = emailSender.latestTokenFor(volEmail);
        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + volToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvalStatus").value("PENDING"))
                .andExpect(jsonPath("$.adminApprovalRequired").value(true));
        VolunteerProfile volProfile = volunteerProfileRepository.findById(
                userRepository.findByEmailIgnoreCase(volEmail).orElseThrow().getId()
        ).orElseThrow();
        assertThat(volProfile.getVerificationStatus()).isEqualTo(VerificationStatus.PENDING);

        // Login rate limiting per email (configured max 4/120s)
        for (int i = 0; i < 4; i++) {
            mockMvc.perform(post("/api/v1/auth/login")
                            .cookie(csrf.cookie())
                            .header(csrf.headerName(), csrf.token())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"email":"ratelimit.login@equimeal.lk","password":"wrong password attempt 26"}
                                    """))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/v1/auth/login")
                        .cookie(csrf.cookie())
                        .header(csrf.headerName(), csrf.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"ratelimit.login@equimeal.lk","password":"wrong password attempt 26"}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"));

        // Protected admin endpoints require authentication
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized());

        // Credentialed CORS preflight works for trusted origin and blocks untrusted
        mockMvc.perform(options("/api/v1/auth/login")
                        .header("Origin", "http://localhost:3000")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "Content-Type, X-XSRF-TOKEN"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:3000"))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

        // Absolute session expiry ceiling rejects refresh even if current token window is valid
        String absEmail = "abs.session@equimeal.lk";
        registerAndVerifyDonor(absEmail, "absolute session passphrase 26", "Absolute Session");
        SessionPair absSession = signIn(absEmail, "absolute session passphrase 26", csrf);
        String absHash = SecurityTokenGenerator.sha256Hex(absSession.refreshCookie().getValue());
        jdbcTemplate.update(
                "UPDATE refresh_tokens SET created_at = NOW() - INTERVAL '31 days' WHERE token_hash = ?",
                absHash
        );
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(csrf.cookie(), absSession.refreshCookie())
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_ABSOLUTE_EXPIRED"));
    }

    private void registerDonor(String email, String password, String fullName) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s",
                                  "fullName": "%s",
                                  "role": "DONOR",
                                  "districtId": %d,
                                  "donorProfile": { "donorType": "INDIVIDUAL" }
                                }
                                """.formatted(email, password, fullName, colomboId)))
                .andExpect(status().isAccepted());
    }

    private void registerNgo(String email, String password, String orgName, String regNo) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s",
                                  "fullName": "Coordinator User",
                                  "role": "NGO",
                                  "districtId": %d,
                                  "ngoProfile": {
                                    "organizationName": "%s",
                                    "registrationNumber": "%s",
                                    "ngoType": "CHARITY"
                                  }
                                }
                                """.formatted(email, password, colomboId, orgName, regNo)))
                .andExpect(status().isAccepted());
    }

    private void registerAndVerifyDonor(String email, String password, String fullName) throws Exception {
        registerDonor(email, password, fullName);
        String token = emailSender.latestTokenFor(email);
        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + token + "\"}"))
                .andExpect(status().isOk());
    }

    private CsrfBundle fetchCsrf() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/v1/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        Cookie cookie = result.getResponse().getCookie("XSRF-TOKEN");
        assertThat(cookie).isNotNull();
        return new CsrfBundle(json.get("token").asString(), json.get("headerName").asString(), cookie);
    }

    private SessionPair signIn(String email, String password, CsrfBundle csrf) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .header("Origin", "http://localhost:3000")
                        .cookie(csrf.cookie())
                        .header(csrf.headerName(), csrf.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String accessToken = objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asString();
        Cookie refreshCookie = res.getResponse().getCookie(authCookieService.getRefreshCookieName());
        assertThat(refreshCookie).isNotNull();
        return new SessionPair(accessToken, refreshCookie);
    }

    private record CsrfBundle(String token, String headerName, Cookie cookie) {}

    private record SessionPair(String accessToken, Cookie refreshCookie) {}
}
