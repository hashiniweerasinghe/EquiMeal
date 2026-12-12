package com.equimeal.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.equimeal.auth.entity.UserSecurityToken;
import com.equimeal.auth.repository.RefreshTokenRepository;
import com.equimeal.auth.repository.UserSecurityTokenRepository;
import com.equimeal.auth.security.AuthCookieService;
import com.equimeal.auth.security.EquiMealAuthorizationService;
import com.equimeal.auth.security.JwtTokenService;
import com.equimeal.auth.security.SessionAwareJwtAuthenticationConverter;
import com.equimeal.auth.service.AdminProvisioningService;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.SecurityTokenType;
import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.notification.email.EmailMessage;
import com.equimeal.notification.email.EmailSender;
import com.equimeal.reference.entity.District;
import com.equimeal.reference.repository.DistrictRepository;
import com.equimeal.user.entity.User;
import com.equimeal.user.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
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
import org.springframework.security.core.Authentication;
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
@Import(PasswordResetAndRbacIntegrationTest.ResetEmailTestConfig.class)
@TestPropertySource(properties = {
        "app.security.jwt.allow-ephemeral-dev-key=true",
        "app.security.session.cookie-secure=false",
        "app.security.csrf.cookie-secure=false",
        "app.email.provider=noop",
        "app.security.rate-limit.window-seconds=120",
        "app.security.rate-limit.max-register-attempts-per-ip=100",
        "app.security.rate-limit.max-login-attempts-per-ip=100",
        "app.security.rate-limit.max-refresh-attempts-per-ip=100",
        "app.security.rate-limit.max-verify-attempts-per-ip=100",
        "app.security.rate-limit.max-resend-attempts-per-ip=100",
        "app.security.rate-limit.max-forgot-password-attempts-per-ip=100",
        "app.security.rate-limit.max-reset-password-attempts-per-ip=100",
        "app.security.rate-limit.forgot-password-cooldown-seconds=60"
})
class PasswordResetAndRbacIntegrationTest {

    private static final Pattern VERIFY_FRAGMENT = Pattern.compile("/verify-email#token=([A-Za-z0-9_-]+)");
    private static final Pattern RESET_FRAGMENT = Pattern.compile("/reset-password#token=([A-Za-z0-9_-]+)");

    @TestConfiguration
    static class ResetEmailTestConfig {
        @Bean
        @Primary
        CapturingMailBox resetCapturingMailBox() {
            return new CapturingMailBox();
        }
    }

    static class CapturingMailBox implements EmailSender {
        final List<EmailMessage> messages = new CopyOnWriteArrayList<>();

        @Override
        public void send(EmailMessage message) {
            messages.add(message);
        }

        void clear() {
            messages.clear();
        }

        String latestToken(String email, Pattern pattern) {
            return messages.stream()
                    .filter(m -> email.equalsIgnoreCase(m.to()))
                    .map(m -> {
                        Matcher matcher = pattern.matcher(m.htmlBody());
                        return matcher.find() ? matcher.group(1) : null;
                    })
                    .filter(t -> t != null)
                    .reduce((a, b) -> b)
                    .orElseThrow(() -> new IllegalStateException("No matching link found for " + email));
        }
    }

    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16.8-alpine");

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private CapturingMailBox mailBox;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DistrictRepository districtRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserSecurityTokenRepository userSecurityTokenRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private AdminProvisioningService adminProvisioningService;

    @Autowired
    private EquiMealAuthorizationService authorizationService;

    @Autowired
    private JwtTokenService jwtTokenService;

    @Autowired
    private SessionAwareJwtAuthenticationConverter jwtAuthConverter;

    @Autowired
    private AuthCookieService authCookieService;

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
        mailBox.clear();
    }

    @Test
    void districtsEndpointListsAll25DistrictsAndPasswordResetEnforcesSecurityLifecycle() throws Exception {
        mockMvc.perform(get("/api/v1/districts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(25));

        String email = "reset.donor@equimeal.lk";
        String oldPass = "OldCeylonSharePass2026!";
        String newPass = "NewCeylonSharePass2026!";
        registerAndVerifyDonor(email, oldPass, "Reset Donor");
        String staleVerifyToken = mailBox.latestToken(email, VERIFY_FRAGMENT);

        CsrfBundle csrf = fetchCsrf();
        SessionPair activeSession = signIn(email, oldPass, csrf);

        // Nonexistent or unverified account gets uniform 202 and sends zero reset emails
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ghost.reset@equimeal.lk\"}"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));
        assertThat(mailBox.messages).noneMatch(m -> "ghost.reset@equimeal.lk".equals(m.to()));

        // Verified donor requests password reset -> email sent post-commit with /reset-password#token=...
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted());
        String firstResetToken = mailBox.latestToken(email, RESET_FRAGMENT);
        EmailMessage resetMail = mailBox.messages.stream()
                .filter(m -> m.subject().contains("Reset"))
                .reduce((a, b) -> b)
                .orElseThrow();
        assertThat(resetMail.htmlBody()).contains("30 minutes").contains("/reset-password#token=").doesNotContain("?token=");

        // Cooldown active (within 60s) suppresses duplicate forgot-password email while returning uniform 202
        int msgCountDuringCooldown = mailBox.messages.size();
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted());
        assertThat(mailBox.messages).hasSize(msgCountDuringCooldown);

        // Age cooldown and issue second reset token -> supersedes first token
        User targetUser = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        jdbcTemplate.update(
                "UPDATE user_security_tokens SET created_at = NOW() - INTERVAL '5 minutes' WHERE user_id = ? AND token_type = 'PASSWORD_RESET'",
                targetUser.getId()
        );
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted());
        String secondResetToken = mailBox.latestToken(email, RESET_FRAGMENT);

        // Wrong token type (EMAIL_VERIFICATION) rejected on reset-password
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + staleVerifyToken + "\",\"newPassword\":\"" + newPass + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("RESET_TOKEN_INVALID"));

        // Superseded first reset token rejected
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + firstResetToken + "\",\"newPassword\":\"" + newPass + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("RESET_TOKEN_USED"));

        // Weak password rejected without consuming valid token
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + secondResetToken + "\",\"newPassword\":\"short\"}"))
                .andExpect(status().isBadRequest());

        // Concurrent reset execution lets only one caller consume secondResetToken
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Callable<Integer> call = () -> mockMvc.perform(post("/api/v1/auth/reset-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"token\":\"" + secondResetToken + "\",\"newPassword\":\"" + newPass + "\"}"))
                    .andReturn()
                    .getResponse()
                    .getStatus();
            List<Future<Integer>> results = pool.invokeAll(List.of(call, call));
            assertThat(List.of(results.get(0).get(), results.get(1).get()))
                    .containsExactlyInAnyOrder(200, 400);
        }

        // Security change notice delivered post-commit
        assertThat(mailBox.messages).anyMatch(m -> m.subject().contains("changed") && email.equals(m.to()));

        // Existing access token and refresh cookie are immediately revoked after password reset
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + activeSession.accessToken()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(csrf.cookie(), activeSession.refreshCookie())
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isUnauthorized());

        // Old password rejected; new password succeeds
        mockMvc.perform(post("/api/v1/auth/login")
                        .cookie(csrf.cookie())
                        .header(csrf.headerName(), csrf.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + oldPass + "\"}"))
                .andExpect(status().isUnauthorized());
        signIn(email, newPass, csrf);

        // Expired token rejected cleanly
        UserSecurityToken expiredReset = new UserSecurityToken(
                targetUser,
                "e".repeat(64),
                SecurityTokenType.PASSWORD_RESET,
                java.time.Instant.now().plusSeconds(60)
        );
        expiredReset = userSecurityTokenRepository.saveAndFlush(expiredReset);
        jdbcTemplate.update(
                "UPDATE user_security_tokens SET created_at = NOW() - INTERVAL '2 hours', expires_at = NOW() - INTERVAL '1 hour' WHERE id = ?",
                expiredReset.getId()
        );
        // Hash-mismatch unknown check + expired row check: use real generator for direct expired token check
        String rawExpired = "expired-reset-token-for-expiry-check-01";
        String hashExpired = com.equimeal.auth.security.SecurityTokenGenerator.sha256Hex(rawExpired);
        jdbcTemplate.update("UPDATE user_security_tokens SET token_hash = ? WHERE id = ?", hashExpired, expiredReset.getId());
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + rawExpired + "\",\"newPassword\":\"" + newPass + "2\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("RESET_TOKEN_EXPIRED"));
    }

    @Test
    void enforcesAllFiveRoleAuthorizationsAdminProvisioningApprovalsAndLastAdminProtection() throws Exception {
        // Provision two administrators cleanly via manual AdminProvisioningService
        String admin1Email = "ops.admin1@equimeal.lk";
        String admin2Email = "ops.admin2@equimeal.lk";
        String adminPass = "SriLankaPlatformAdmin2026!";
        UUID admin1Id = adminProvisioningService.provisionAdmin(admin1Email, adminPass, "Primary Admin", "LK-11");
        UUID admin2Id = adminProvisioningService.provisionAdmin(admin2Email, adminPass, "Secondary Admin", "LK-11");
        assertThat(admin1Id).isNotEqualTo(admin2Id);

        // Register Donor, Beneficiary, NGO, Volunteer and verify email for all
        String donorEmail = "rbac.donor@equimeal.lk";
        String benEmail = "rbac.ben@equimeal.lk";
        String ngoEmail = "rbac.ngo@equimeal.lk";
        String volEmail = "rbac.vol@equimeal.lk";
        String sharedPass = "RbacSecurityPassphrase2026!";

        registerAndVerifyDonor(donorEmail, sharedPass, "Rbac Donor");
        registerAndVerifyBeneficiary(benEmail, sharedPass, "Rbac Beneficiary");
        registerAndVerifyNgo(ngoEmail, sharedPass, "Rbac NGO", "NGO-RBAC-2026");
        registerAndVerifyVolunteer(volEmail, sharedPass, "Rbac Volunteer");

        CsrfBundle csrf = fetchCsrf();
        SessionPair admin1Session = signIn(admin1Email, adminPass, csrf);
        SessionPair donorSession = signIn(donorEmail, sharedPass, csrf);
        SessionPair benSession = signIn(benEmail, sharedPass, csrf);
        SessionPair ngoSession = signIn(ngoEmail, sharedPass, csrf);
        SessionPair volSession = signIn(volEmail, sharedPass, csrf);

        // Authorization service checks across all 5 roles
        Authentication donorAuth = jwtAuthConverter.convert(jwtTokenService.decodeAndValidate(donorSession.accessToken()));
        Authentication benAuth = jwtAuthConverter.convert(jwtTokenService.decodeAndValidate(benSession.accessToken()));
        Authentication ngoAuth = jwtAuthConverter.convert(jwtTokenService.decodeAndValidate(ngoSession.accessToken()));
        Authentication volAuth = jwtAuthConverter.convert(jwtTokenService.decodeAndValidate(volSession.accessToken()));
        Authentication adminAuth = jwtAuthConverter.convert(jwtTokenService.decodeAndValidate(admin1Session.accessToken()));

        assertThat(authorizationService.canSubmitFoodDonation(donorAuth)).isTrue();
        assertThat(authorizationService.canSubmitFoodDonation(benAuth)).isFalse();
        assertThat(authorizationService.canSubmitFoodRequest(benAuth)).isTrue();
        assertThat(authorizationService.canSubmitFoodRequest(ngoAuth)).isFalse(); // Pending NGO blocked
        assertThat(authorizationService.canAccessVolunteerOperationalTasks(volAuth)).isFalse(); // Pending Volunteer blocked
        assertThat(authorizationService.isAdmin(adminAuth)).isTrue();
        assertThat(authorizationService.isAdmin(donorAuth)).isFalse();

        UUID ngoId = userRepository.findByEmailIgnoreCase(ngoEmail).orElseThrow().getId();
        UUID volId = userRepository.findByEmailIgnoreCase(volEmail).orElseThrow().getId();

        // Non-admin attempts on admin endpoint rejected with 403
        mockMvc.perform(patch("/api/v1/admin/accounts/" + ngoId + "/ngo-verification")
                        .header("Authorization", "Bearer " + donorSession.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"VERIFIED\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        // Rejection without reason fails 400
        mockMvc.perform(patch("/api/v1/admin/accounts/" + ngoId + "/ngo-verification")
                        .header("Authorization", "Bearer " + admin1Session.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"REJECTED\",\"reason\":\"no\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("REASON_REQUIRED"));

        // Admin verifies NGO and Volunteer -> operational gates unlock cleanly
        mockMvc.perform(patch("/api/v1/admin/accounts/" + ngoId + "/ngo-verification")
                        .header("Authorization", "Bearer " + admin1Session.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"VERIFIED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvalStatus").value("VERIFIED"));

        mockMvc.perform(patch("/api/v1/admin/accounts/" + volId + "/volunteer-verification")
                        .header("Authorization", "Bearer " + admin1Session.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"VERIFIED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvalStatus").value("VERIFIED"));

        Authentication verifiedNgoAuth = jwtAuthConverter.convert(jwtTokenService.decodeAndValidate(ngoSession.accessToken()));
        Authentication verifiedVolAuth = jwtAuthConverter.convert(jwtTokenService.decodeAndValidate(volSession.accessToken()));
        assertThat(authorizationService.canSubmitFoodRequest(verifiedNgoAuth)).isTrue();
        assertThat(authorizationService.canAccessVolunteerOperationalTasks(verifiedVolAuth)).isTrue();

        // Admin suspends donor with required reason -> donor's sessions and JWT immediately invalidated
        UUID donorId = userRepository.findByEmailIgnoreCase(donorEmail).orElseThrow().getId();
        mockMvc.perform(patch("/api/v1/admin/accounts/" + donorId + "/status")
                        .header("Authorization", "Bearer " + admin1Session.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SUSPENDED\",\"reason\":\"Policy review requested\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountStatus").value("SUSPENDED"));

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + donorSession.accessToken()))
                .andExpect(status().isUnauthorized());

        // Deactivate admin2 succeeds because admin1 remains active; deactivating last admin1 is blocked (409)
        mockMvc.perform(patch("/api/v1/admin/accounts/" + admin2Id + "/status")
                        .header("Authorization", "Bearer " + admin1Session.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DEACTIVATED\",\"reason\":\"Operator rotation completed\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountStatus").value("DEACTIVATED"));

        mockMvc.perform(patch("/api/v1/admin/accounts/" + admin1Id + "/status")
                        .header("Authorization", "Bearer " + admin1Session.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SUSPENDED\",\"reason\":\"Attempt self lock\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LAST_ACTIVE_ADMIN_PROTECTED"));
    }

    private void registerAndVerifyDonor(String email, String password, String fullName) throws Exception {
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
        verifyFromMailbox(email);
    }

    private void registerAndVerifyBeneficiary(String email, String password, String fullName) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s",
                                  "fullName": "%s",
                                  "role": "BENEFICIARY",
                                  "districtId": %d
                                }
                                """.formatted(email, password, fullName, colomboId)))
                .andExpect(status().isAccepted());
        verifyFromMailbox(email);
    }

    private void registerAndVerifyNgo(String email, String password, String orgName, String regNo) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s",
                                  "fullName": "NGO Coordinator",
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
        verifyFromMailbox(email);
    }

    private void registerAndVerifyVolunteer(String email, String password, String fullName) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s",
                                  "fullName": "%s",
                                  "role": "VOLUNTEER",
                                  "districtId": %d
                                }
                                """.formatted(email, password, fullName, colomboId)))
                .andExpect(status().isAccepted());
        verifyFromMailbox(email);
    }

    private void verifyFromMailbox(String email) throws Exception {
        String token = mailBox.latestToken(email, VERIFY_FRAGMENT);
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
