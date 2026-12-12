package com.equimeal.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.equimeal.audit.entity.AuditLog;
import com.equimeal.audit.repository.AuditLogRepository;
import com.equimeal.auth.dto.LoginCredentialsCommand;
import com.equimeal.auth.dto.LoginFoundationResult;
import com.equimeal.auth.entity.UserSecurityToken;
import com.equimeal.auth.exception.AccountLifecycleException;
import com.equimeal.auth.exception.InvalidCredentialsException;
import com.equimeal.auth.repository.UserSecurityTokenRepository;
import com.equimeal.auth.service.AccountLifecyclePolicy;
import com.equimeal.auth.service.LoginFoundationService;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.DonorType;
import com.equimeal.common.enums.LocaleCode;
import com.equimeal.common.enums.SecurityTokenType;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.reference.entity.District;
import com.equimeal.reference.repository.DistrictRepository;
import com.equimeal.user.entity.DonorProfile;
import com.equimeal.user.entity.NgoProfile;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.UserProfile;
import com.equimeal.user.entity.VolunteerProfile;
import com.equimeal.user.repository.DonorProfileRepository;
import com.equimeal.user.repository.NgoProfileRepository;
import com.equimeal.user.repository.UserProfileRepository;
import com.equimeal.user.repository.UserRepository;
import com.equimeal.user.repository.VolunteerProfileRepository;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@Testcontainers
@TestPropertySource(properties = {
        "app.security.jwt.allow-ephemeral-dev-key=true",
        "app.security.session.cookie-secure=false",
        "app.security.csrf.cookie-secure=false",
        "app.email.provider=noop",
        "app.security.rate-limit.window-seconds=60",
        "app.security.rate-limit.max-register-attempts-per-ip=50",
        "app.security.rate-limit.max-register-attempts-per-email=3"
})
class AuthFoundationIntegrationTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16.8-alpine");

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private DistrictRepository districtRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Autowired
    private DonorProfileRepository donorProfileRepository;

    @Autowired
    private NgoProfileRepository ngoProfileRepository;

    @Autowired
    private VolunteerProfileRepository volunteerProfileRepository;

    @Autowired
    private UserSecurityTokenRepository userSecurityTokenRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private LoginFoundationService loginFoundationService;

    @Autowired
    private AccountLifecyclePolicy accountLifecyclePolicy;

    private MockMvc mockMvc;
    private Short colomboId;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
        District colombo = districtRepository.findByCode("LK-11").orElseThrow();
        colomboId = colombo.getId();
    }

    @Test
    void registersDonorWithArgon2idProfileVerificationTokenAndAuditLog() throws Exception {
        String email = "donor.hotel@equimeal.lk";
        String rawPassword = "  CeylonHospitalityShare2026!  ";
        String payload = """
                {
                  "email": "  Donor.Hotel@EquiMeal.LK ",
                  "password": "%s",
                  "fullName": "Nimali Jayawardena",
                  "role": "DONOR",
                  "districtId": %d,
                  "phone": "+94 77 123 4567",
                  "addressLine": "42 Galle Road, Colombo 03",
                  "preferredLocale": "SI",
                  "donorProfile": {
                    "donorType": "HOTEL",
                    "organizationName": "Green Leaf Hotel Colombo",
                    "businessRegNo": "PV-99102"
                  }
                }
                """.formatted(rawPassword, colomboId);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("ACCEPTED"))
                .andExpect(jsonPath("$.userId").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        User savedUser = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(savedUser.getEmail()).isEqualTo(email);
        assertThat(savedUser.getRole()).isEqualTo(UserRole.DONOR);
        assertThat(savedUser.getStatus()).isEqualTo(AccountStatus.PENDING_VERIFICATION);
        assertThat(savedUser.isEmailVerified()).isFalse();
        assertThat(savedUser.getPreferredLocale()).isEqualTo(LocaleCode.SI);
        assertThat(savedUser.getPasswordHash()).startsWith("$argon2id$");
        assertThat(passwordEncoder.matches(rawPassword, savedUser.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches(rawPassword.trim(), savedUser.getPasswordHash())).isFalse();

        UserProfile profile = userProfileRepository.findById(savedUser.getId()).orElseThrow();
        assertThat(profile.getFullName()).isEqualTo("Nimali Jayawardena");
        assertThat(profile.getDistrict().getId()).isEqualTo(colomboId);

        DonorProfile donorProfile = donorProfileRepository.findById(savedUser.getId()).orElseThrow();
        assertThat(donorProfile.getDonorType()).isEqualTo(DonorType.HOTEL);
        assertThat(donorProfile.getVerificationStatus()).isEqualTo(VerificationStatus.UNVERIFIED);

        List<UserSecurityToken> tokens = userSecurityTokenRepository.findAll().stream()
                .filter(t -> t.getUser().getId().equals(savedUser.getId()))
                .toList();
        assertThat(tokens).hasSize(1);
        assertThat(tokens.getFirst().getTokenType()).isEqualTo(SecurityTokenType.EMAIL_VERIFICATION);
        assertThat(tokens.getFirst().getTokenHash()).hasSize(64);

        List<AuditLog> audits = auditLogRepository.findAll().stream()
                .filter(a -> "AUTH_USER_REGISTERED".equals(a.getAction()) && savedUser.getId().equals(a.getEntityId()))
                .toList();
        assertThat(audits).hasSize(1);
    }

    @Test
    void registersBeneficiaryNgoAndVolunteerWithExpectedApprovalDefaults() throws Exception {
        String beneficiaryPayload = """
                {
                  "email": "beneficiary.one@equimeal.lk",
                  "password": "community support lanka 2026",
                  "fullName": "Kasun Bandara",
                  "role": "BENEFICIARY",
                  "districtId": %d
                }
                """.formatted(colomboId);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(beneficiaryPayload))
                .andExpect(status().isAccepted());
        User beneficiary = userRepository.findByEmailIgnoreCase("beneficiary.one@equimeal.lk").orElseThrow();
        assertThat(beneficiary.getStatus()).isEqualTo(AccountStatus.PENDING_VERIFICATION);
        assertThat(userProfileRepository.findById(beneficiary.getId())).isPresent();

        String ngoPayload = """
                {
                  "email": "ngo.partner@equimeal.lk",
                  "password": "lanka relief community food net",
                  "fullName": "Ruwan Silva",
                  "role": "NGO",
                  "districtId": %d,
                  "ngoProfile": {
                    "organizationName": "Lanka Food Rescue Foundation",
                    "registrationNumber": "NGO-SL-2026-001",
                    "ngoType": "CHARITY",
                    "capacityServings": 450
                  }
                }
                """.formatted(colomboId);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ngoPayload))
                .andExpect(status().isAccepted());
        User ngoUser = userRepository.findByEmailIgnoreCase("ngo.partner@equimeal.lk").orElseThrow();
        NgoProfile ngoProfile = ngoProfileRepository.findById(ngoUser.getId()).orElseThrow();
        assertThat(ngoProfile.getVerificationStatus()).isEqualTo(VerificationStatus.PENDING);

        String volunteerPayload = """
                {
                  "email": "volunteer.driver@equimeal.lk",
                  "password": "safe volunteer delivery colombo",
                  "fullName": "Tharindu Fernando",
                  "role": "VOLUNTEER",
                  "districtId": %d
                }
                """.formatted(colomboId);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(volunteerPayload))
                .andExpect(status().isAccepted());
        User volunteerUser = userRepository.findByEmailIgnoreCase("volunteer.driver@equimeal.lk").orElseThrow();
        VolunteerProfile volunteerProfile = volunteerProfileRepository.findById(volunteerUser.getId()).orElseThrow();
        assertThat(volunteerProfile.getVerificationStatus()).isEqualTo(VerificationStatus.PENDING);
    }

    @Test
    void rejectsAdminAndInvalidRolesAndRollsBackOnNgoRegNoConflict() throws Exception {
        String adminPayload = """
                {
                  "email": "bad.admin@equimeal.lk",
                  "password": "admin escalation attempt 2026",
                  "fullName": "Attempted Admin",
                  "role": "ADMIN",
                  "districtId": %d
                }
                """.formatted(colomboId);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(adminPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ADMIN_REGISTRATION_FORBIDDEN"));
        assertThat(userRepository.findByEmailIgnoreCase("bad.admin@equimeal.lk")).isEmpty();

        String badRolePayload = """
                {
                  "email": "bad.role@equimeal.lk",
                  "password": "super user role attempt 2026",
                  "fullName": "Unknown Role",
                  "role": "SUPERADMIN",
                  "districtId": %d
                }
                """.formatted(colomboId);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badRolePayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_REQUEST"));

        String firstNgo = """
                {
                  "email": "ngo.conflict1@equimeal.lk",
                  "password": "first ngo valid passphrase 26",
                  "fullName": "First Ngo",
                  "role": "NGO",
                  "districtId": %d,
                  "ngoProfile": {
                    "organizationName": "First Care",
                    "registrationNumber": "NGO-SL-UNIQUE-77",
                    "ngoType": "CHARITY"
                  }
                }
                """.formatted(colomboId);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(firstNgo))
                .andExpect(status().isAccepted());

        String duplicateRegNgo = """
                {
                  "email": "ngo.conflict2@equimeal.lk",
                  "password": "second ngo valid passphrase 26",
                  "fullName": "Second Ngo",
                  "role": "NGO",
                  "districtId": %d,
                  "ngoProfile": {
                    "organizationName": "Second Care",
                    "registrationNumber": "NGO-SL-UNIQUE-77",
                    "ngoType": "CHARITY"
                  }
                }
                """.formatted(colomboId);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(duplicateRegNgo))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NGO_REGISTRATION_CONFLICT"));

        assertThat(userRepository.findByEmailIgnoreCase("ngo.conflict2@equimeal.lk")).isEmpty();
    }

    @Test
    void duplicateEmailReturnsUniformAcceptedResponseAndHandlesConcurrentRace() throws Exception {
        String firstBody = """
                {
                  "email": "duplicate.check@equimeal.lk",
                  "password": "initial secure passphrase 26",
                  "fullName": "Original User",
                  "role": "BENEFICIARY",
                  "districtId": %d
                }
                """.formatted(colomboId);
        String duplicateBody = """
                {
                  "email": "  DUPLICATE.CHECK@EQUIMEAL.LK ",
                  "password": "another secure passphrase 26",
                  "fullName": "Second Attempt",
                  "role": "BENEFICIARY",
                  "districtId": %d
                }
                """.formatted(colomboId);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(firstBody))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(duplicateBody))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        List<User> matchedUsers = userRepository.findAll().stream()
                .filter(u -> "duplicate.check@equimeal.lk".equals(u.getEmail()))
                .toList();
        assertThat(matchedUsers).hasSize(1);
        assertThat(auditLogRepository.findAll())
                .anyMatch(a -> "AUTH_REGISTER_DUPLICATE_ATTEMPT".equals(a.getAction())
                        && matchedUsers.getFirst().getId().equals(a.getEntityId()));

        String raceEmail = "concurrent.race@equimeal.lk";
        String racePayload = """
                {
                  "email": "%s",
                  "password": "concurrent registration passphrase",
                  "fullName": "Concurrent Racer",
                  "role": "BENEFICIARY",
                  "districtId": %d
                }
                """.formatted(raceEmail, colomboId);

        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Callable<MvcResult> task = () -> mockMvc.perform(post("/api/v1/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(racePayload))
                    .andReturn();
            List<Future<MvcResult>> futures = pool.invokeAll(List.of(task, task));
            for (Future<MvcResult> future : futures) {
                assertThat(future.get().getResponse().getStatus()).isEqualTo(202);
            }
        }
        assertThat(userRepository.findAll().stream().filter(u -> raceEmail.equals(u.getEmail())).toList())
                .hasSize(1);
    }

    @Test
    void enforcesPerEmailRateLimitAndLeavesLoginEndpointClosed() throws Exception {
        String payload = """
                {
                  "email": "ratelimit.target@equimeal.lk",
                  "password": "rate limited registration passphrase",
                  "fullName": "Rate Limited",
                  "role": "BENEFICIARY",
                  "districtId": %d
                }
                """.formatted(colomboId);

        for (int attempt = 0; attempt < 3; attempt++) {
            mockMvc.perform(post("/api/v1/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                    .andExpect(status().isAccepted());
        }

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"x@y.com\",\"password\":\"test\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_TOKEN_INVALID"));

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginFoundationEnforcesPasswordFirstLifecycleAndApprovalPolicies() throws Exception {
        String ngoEmail = "login.ngo@equimeal.lk";
        String ngoPass = "verified ngo strong passphrase 26";
        String ngoPayload = """
                {
                  "email": "%s",
                  "password": "%s",
                  "fullName": "Login Test NGO",
                  "role": "NGO",
                  "districtId": %d,
                  "ngoProfile": {
                    "organizationName": "Login Care NGO",
                    "registrationNumber": "NGO-LOGIN-01",
                    "ngoType": "COMMUNITY"
                  }
                }
                """.formatted(ngoEmail, ngoPass, colomboId);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ngoPayload))
                .andExpect(status().isAccepted());

        // Unknown email -> generic invalid credentials
        assertThatThrownBy(() -> loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand("missing.user@equimeal.lk", ngoPass, "127.0.0.1")
        )).isInstanceOf(InvalidCredentialsException.class);

        // Wrong password on PENDING_VERIFICATION user -> still returns InvalidCredentialsException (not EMAIL_NOT_VERIFIED!)
        assertThatThrownBy(() -> loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand(ngoEmail, "wrong password guess 2026", "127.0.0.1")
        )).isInstanceOf(InvalidCredentialsException.class);

        // Correct password while PENDING_VERIFICATION -> EMAIL_NOT_VERIFIED
        assertThatThrownBy(() -> loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand(ngoEmail, ngoPass, "127.0.0.1")
        ))
                .isInstanceOf(AccountLifecycleException.class)
                .satisfies(ex -> assertThat(((AccountLifecycleException) ex).getCode()).isEqualTo("EMAIL_NOT_VERIFIED"));

        // Verify email & activate NGO (profile still PENDING admin approval)
        User ngoUser = userRepository.findByEmailIgnoreCase(ngoEmail).orElseThrow();
        ngoUser.setEmailVerified(true);
        ngoUser.setStatus(AccountStatus.ACTIVE);
        ngoUser = userRepository.saveAndFlush(ngoUser);

        LoginFoundationResult pendingApprovalResult = loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand("  LOGIN.NGO@EQUIMEAL.LK ", ngoPass, "127.0.0.1")
        );
        assertThat(pendingApprovalResult.operationallyApproved()).isFalse();
        assertThat(pendingApprovalResult.operationalApprovalStatus()).isEqualTo(VerificationStatus.PENDING);
        assertThatThrownBy(() -> accountLifecyclePolicy.assertOperationallyApproved(pendingApprovalResult))
                .isInstanceOf(AccountLifecycleException.class)
                .satisfies(ex -> assertThat(((AccountLifecycleException) ex).getCode()).isEqualTo("ADMIN_APPROVAL_REQUIRED"));

        // Admin approves NGO profile -> operationallyApproved becomes true
        NgoProfile ngoProfile = ngoProfileRepository.findById(ngoUser.getId()).orElseThrow();
        ngoProfile.setVerificationStatus(VerificationStatus.VERIFIED);
        ngoProfile.setVerifiedAt(Instant.now());
        ngoProfileRepository.saveAndFlush(ngoProfile);

        LoginFoundationResult approvedResult = loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand(ngoEmail, ngoPass, "127.0.0.1")
        );
        assertThat(approvedResult.operationallyApproved()).isTrue();
        accountLifecyclePolicy.assertOperationallyApproved(approvedResult);

        // Suspended & Deactivated rejection
        ngoUser.setStatus(AccountStatus.SUSPENDED);
        ngoUser = userRepository.saveAndFlush(ngoUser);
        assertThatThrownBy(() -> loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand(ngoEmail, ngoPass, "127.0.0.1")
        ))
                .isInstanceOf(AccountLifecycleException.class)
                .satisfies(ex -> assertThat(((AccountLifecycleException) ex).getCode()).isEqualTo("ACCOUNT_SUSPENDED"));

        ngoUser.setStatus(AccountStatus.DEACTIVATED);
        userRepository.saveAndFlush(ngoUser);
        assertThatThrownBy(() -> loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand(ngoEmail, ngoPass, "127.0.0.1")
        ))
                .isInstanceOf(AccountLifecycleException.class)
                .satisfies(ex -> assertThat(((AccountLifecycleException) ex).getCode()).isEqualTo("ACCOUNT_DEACTIVATED"));
    }

    @Test
    void enforcesValidationErrorsAndVolunteerApprovalGating() throws Exception {
        String shortPasswordPayload = """
                {
                  "email": "invalid.payload@equimeal.lk",
                  "password": "short",
                  "fullName": "Test User",
                  "role": "BENEFICIARY",
                  "districtId": 9999
                }
                """;
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(shortPasswordPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.password").exists());

        String invalidDistrictPayload = """
                {
                  "email": "invalid.district@equimeal.lk",
                  "password": "valid long passphrase for district",
                  "fullName": "Test User",
                  "role": "BENEFICIARY",
                  "districtId": 9999
                }
                """;
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidDistrictPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.districtId").exists());

        String volEmail = "volunteer.gate@equimeal.lk";
        String volPass = "volunteer gate passphrase 2026";
        String volPayload = """
                {
                  "email": "%s",
                  "password": "%s",
                  "fullName": "Volunteer Gate Test",
                  "role": "VOLUNTEER",
                  "districtId": %d
                }
                """.formatted(volEmail, volPass, colomboId);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(volPayload))
                .andExpect(status().isAccepted());

        User volUser = userRepository.findByEmailIgnoreCase(volEmail).orElseThrow();
        volUser.setEmailVerified(true);
        volUser.setStatus(AccountStatus.ACTIVE);
        volUser = userRepository.saveAndFlush(volUser);

        LoginFoundationResult pendingVolunteer = loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand(volEmail, volPass, "127.0.0.1")
        );
        assertThat(pendingVolunteer.operationallyApproved()).isFalse();
        assertThat(pendingVolunteer.operationalApprovalStatus()).isEqualTo(VerificationStatus.PENDING);

        VolunteerProfile volProfile = volunteerProfileRepository.findById(volUser.getId()).orElseThrow();
        volProfile.setVerificationStatus(VerificationStatus.VERIFIED);
        volProfile.setVerifiedAt(Instant.now());
        volunteerProfileRepository.saveAndFlush(volProfile);

        LoginFoundationResult approvedVolunteer = loginFoundationService.authenticateCredentials(
                new LoginCredentialsCommand(volEmail, volPass, "127.0.0.1")
        );
        assertThat(approvedVolunteer.operationallyApproved()).isTrue();
    }
}
