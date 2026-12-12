package com.equimeal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.equimeal.audit.entity.AuditLog;
import com.equimeal.audit.repository.AuditLogRepository;
import com.equimeal.auth.entity.RefreshToken;
import com.equimeal.auth.entity.UserSecurityToken;
import com.equimeal.auth.repository.RefreshTokenRepository;
import com.equimeal.auth.repository.UserSecurityTokenRepository;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.DonorType;
import com.equimeal.common.enums.LocaleCode;
import com.equimeal.common.enums.SecurityTokenType;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.reference.entity.District;
import com.equimeal.reference.repository.AllergenRepository;
import com.equimeal.reference.repository.DistrictRepository;
import com.equimeal.reference.repository.FoodCategoryRepository;
import com.equimeal.user.entity.DonorProfile;
import com.equimeal.user.entity.NgoProfile;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.UserProfile;
import com.equimeal.user.repository.DonorProfileRepository;
import com.equimeal.user.repository.NgoProfileRepository;
import com.equimeal.user.repository.UserProfileRepository;
import com.equimeal.user.repository.UserRepository;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@Testcontainers
@org.springframework.test.context.TestPropertySource(properties = {
        "app.security.jwt.allow-ephemeral-dev-key=true",
        "app.security.session.cookie-secure=false",
        "app.security.csrf.cookie-secure=false",
        "app.email.provider=noop"
})
class DatabaseFoundationIntegrationTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16.8-alpine");

    @Autowired
    private Flyway flyway;

    @Autowired
    private DataSource dataSource;

    @Autowired
    private DistrictRepository districtRepository;

    @Autowired
    private FoodCategoryRepository foodCategoryRepository;

    @Autowired
    private AllergenRepository allergenRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Autowired
    private DonorProfileRepository donorProfileRepository;

    @Autowired
    private NgoProfileRepository ngoProfileRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private UserSecurityTokenRepository userSecurityTokenRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void flywayMigratesV1ToV4CleanlyAndPreservesV1Checksum() {
        flyway.validate();

        MigrationInfo[] applied = flyway.info().applied();
        assertThat(applied).hasSize(4);
        assertThat(applied[0].getVersion().getVersion()).isEqualTo("1");
        assertThat(applied[0].getScript()).isEqualTo("V1__init_baseline.sql");
        assertThat(applied[0].getChecksum()).isEqualTo(-1172130750);
        assertThat(applied[1].getVersion().getVersion()).isEqualTo("2");
        assertThat(applied[2].getVersion().getVersion()).isEqualTo("3");
        assertThat(applied[3].getVersion().getVersion()).isEqualTo("4");
        assertThat(applied[3].getScript()).isEqualTo("V4__create_volunteer_profiles.sql");
    }

    @Test
    void referenceSeedDataContainsAll25SriLankanDistrictsCategoriesAndAllergens() {
        assertThat(districtRepository.count()).isEqualTo(25);
        assertThat(districtRepository.findAllByOrderByNameEnAsc())
                .extracting(District::getProvince)
                .containsExactlyInAnyOrder(
                        "Western", "Western", "Western",
                        "Central", "Central", "Central",
                        "Southern", "Southern", "Southern",
                        "Northern", "Northern", "Northern", "Northern", "Northern",
                        "Eastern", "Eastern", "Eastern",
                        "North Western", "North Western",
                        "North Central", "North Central",
                        "Uva", "Uva",
                        "Sabaragamuwa", "Sabaragamuwa");
        assertThat(districtRepository.findByCode("LK-11")).isPresent();
        assertThat(foodCategoryRepository.findAllByActiveTrueOrderByNameEnAsc()).hasSize(8);
        assertThat(allergenRepository.findAllByOrderByNameEnAsc()).hasSize(9);
    }

    @Test
    void persistsUsersSharedPrimaryKeyProfilesTokensAndAuditLogs() throws InterruptedException {
        User admin = userRepository.saveAndFlush(new User("admin.test@equimeal.lk", "$2a$10$hashA", UserRole.ADMIN));
        User donor = userRepository.saveAndFlush(new User("donor.test@equimeal.lk", "$2a$10$hashD", UserRole.DONOR));
        User ngo = userRepository.saveAndFlush(new User("ngo.test@equimeal.lk", "$2a$10$hashN", UserRole.NGO));

        assertThat(donor.getId()).isNotNull();
        assertThat(donor.getCreatedAt()).isNotNull();
        assertThat(donor.getUpdatedAt()).isNotNull();
        assertThat(donor.getPreferredLocale()).isEqualTo(LocaleCode.EN);

        Instant initialUpdatedAt = donor.getUpdatedAt();
        Thread.sleep(15);
        donor.setPreferredLocale(LocaleCode.SI);
        User updatedDonor = userRepository.saveAndFlush(donor);
        assertThat(updatedDonor.getUpdatedAt()).isAfterOrEqualTo(initialUpdatedAt);

        District colombo = districtRepository.findByCode("LK-11").orElseThrow();
        UserProfile donorUserProfile = userProfileRepository.saveAndFlush(
                new UserProfile(updatedDonor, "Green Kitchen Lanka", colombo));
        assertThat(donorUserProfile.getUserId()).isEqualTo(updatedDonor.getId());

        DonorProfile donorProfile = new DonorProfile(updatedDonor, DonorType.RESTAURANT);
        donorProfile.setOrganizationName("Green Kitchen Lanka");
        donorProfile.setVerificationStatus(VerificationStatus.VERIFIED);
        donorProfile.setVerifiedBy(admin);
        donorProfile.setVerifiedAt(Instant.now());
        DonorProfile savedDonorProfile = donorProfileRepository.saveAndFlush(donorProfile);
        assertThat(savedDonorProfile.getUserId()).isEqualTo(updatedDonor.getId());

        NgoProfile ngoProfile = new NgoProfile(ngo, "Lanka Food Relief", "NGO-REG-2026-001", "Charity");
        ngoProfile.setCapacityServings(250);
        NgoProfile savedNgoProfile = ngoProfileRepository.saveAndFlush(ngoProfile);
        assertThat(savedNgoProfile.getUserId()).isEqualTo(ngo.getId());

        Instant futureExpiry = Instant.now().plus(7, ChronoUnit.DAYS);
        RefreshToken refreshToken = refreshTokenRepository.saveAndFlush(
                new RefreshToken(updatedDonor, "a".repeat(64), UUID.randomUUID(), futureExpiry));
        assertThat(refreshTokenRepository.findByTokenHash("a".repeat(64))).contains(refreshToken);

        UserSecurityToken securityToken = userSecurityTokenRepository.saveAndFlush(
                new UserSecurityToken(
                        updatedDonor,
                        "b".repeat(64),
                        SecurityTokenType.EMAIL_VERIFICATION,
                        Instant.now().plus(1, ChronoUnit.DAYS)));
        assertThat(userSecurityTokenRepository.findByTokenHashAndTokenType(
                        "b".repeat(64), SecurityTokenType.EMAIL_VERIFICATION))
                .contains(securityToken);

        AuditLog auditLog = auditLogRepository.saveAndFlush(new AuditLog(
                admin,
                "DONOR_VERIFIED",
                "DONOR_PROFILE",
                updatedDonor.getId(),
                Map.of("verificationStatus", "VERIFIED"),
                "127.0.0.1"));
        assertThat(auditLog.getId()).isNotNull();
        assertThat(auditLog.getMetadata()).containsEntry("verificationStatus", "VERIFIED");
    }

    @Test
    void enforcesUniqueAndForeignKeyConstraintsAndRestrictsParentDeletes() {
        User user1 = userRepository.saveAndFlush(new User("UniqueUser@equimeal.lk", "$2a$10$hash1", UserRole.BENEFICIARY));
        assertThatThrownBy(() -> userRepository.saveAndFlush(
                new User("uniqueuser@equimeal.lk", "$2a$10$hash2", UserRole.BENEFICIARY)))
                .isInstanceOf(DataIntegrityViolationException.class);

        String duplicateRefreshHash = "c".repeat(64);
        refreshTokenRepository.saveAndFlush(new RefreshToken(
                user1, duplicateRefreshHash, UUID.randomUUID(), Instant.now().plus(1, ChronoUnit.DAYS)));
        assertThatThrownBy(() -> refreshTokenRepository.saveAndFlush(new RefreshToken(
                user1, duplicateRefreshHash, UUID.randomUUID(), Instant.now().plus(1, ChronoUnit.DAYS))))
                .isInstanceOf(DataIntegrityViolationException.class);

        String duplicateSecHash = "d".repeat(64);
        userSecurityTokenRepository.saveAndFlush(new UserSecurityToken(
                user1, duplicateSecHash, SecurityTokenType.PASSWORD_RESET, Instant.now().plus(1, ChronoUnit.HOURS)));
        assertThatThrownBy(() -> userSecurityTokenRepository.saveAndFlush(new UserSecurityToken(
                user1, duplicateSecHash, SecurityTokenType.EMAIL_VERIFICATION, Instant.now().plus(1, ChronoUnit.HOURS))))
                .isInstanceOf(DataIntegrityViolationException.class);

        District kandy = districtRepository.findByCode("LK-21").orElseThrow();
        userProfileRepository.saveAndFlush(new UserProfile(user1, "Protected Profile", kandy));
        assertThatThrownBy(() -> userRepository.deleteById(user1.getId()))
                .isInstanceOf(DataIntegrityViolationException.class);

        User ngoUser = userRepository.saveAndFlush(new User("ngo.badcap@equimeal.lk", "$2a$10$hash3", UserRole.NGO));
        NgoProfile badCapNgo = new NgoProfile(ngoUser, "Bad Cap NGO", "NGO-BAD-001", "Charity");
        badCapNgo.setCapacityServings(0);
        assertThatThrownBy(() -> ngoProfileRepository.saveAndFlush(badCapNgo))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rejectsInvalidEnumsAndTimestampViolationsAtDatabaseLevel() throws SQLException {
        User validUser = userRepository.saveAndFlush(new User("sqlchecks@equimeal.lk", "$2a$10$hash4", UserRole.DONOR));

        try (Connection conn = dataSource.getConnection()) {
            assertSqlCheckViolation(
                    conn,
                    "INSERT INTO users (email, password_hash, role, status, preferred_locale) VALUES ('badrole@equimeal.lk', 'h', 'SUPERADMIN', 'ACTIVE', 'en')");
            assertSqlCheckViolation(
                    conn,
                    "INSERT INTO users (email, password_hash, role, status, preferred_locale) VALUES ('badstatus@equimeal.lk', 'h', 'DONOR', 'UNKNOWN', 'en')");
            assertSqlCheckViolation(
                    conn,
                    "INSERT INTO users (email, password_hash, role, status, preferred_locale) VALUES ('badlocale@equimeal.lk', 'h', 'DONOR', 'ACTIVE', 'fr')");
            assertSqlCheckViolation(
                    conn,
                    "INSERT INTO user_profiles (user_id, full_name, district_id) VALUES (?, 'Missing District', 999)",
                    ps -> ps.setObject(1, validUser.getId()));
            assertSqlCheckViolation(
                    conn,
                    "INSERT INTO refresh_tokens (user_id, token_hash, token_family_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
                    ps -> {
                        Instant now = Instant.now();
                        ps.setObject(1, validUser.getId());
                        ps.setString(2, "e".repeat(64));
                        ps.setObject(3, UUID.randomUUID());
                        ps.setTimestamp(4, Timestamp.from(now.minusSeconds(60)));
                        ps.setTimestamp(5, Timestamp.from(now));
                    });
            assertSqlCheckViolation(
                    conn,
                    "INSERT INTO user_security_tokens (user_id, token_hash, token_type, expires_at, created_at) VALUES (?, ?, 'EMAIL_VERIFICATION', ?, ?)",
                    ps -> {
                        Instant now = Instant.now();
                        ps.setObject(1, validUser.getId());
                        ps.setString(2, "f".repeat(64));
                        ps.setTimestamp(3, Timestamp.from(now.minusSeconds(60)));
                        ps.setTimestamp(4, Timestamp.from(now));
                    });
        }
    }

    @Test
    void enforcesOptimisticLockingAndTransactionRollback() {
        User user = userRepository.saveAndFlush(new User("optimistic@equimeal.lk", "$2a$10$hash5", UserRole.VOLUNTEER));
        User firstCopy = userRepository.findById(user.getId()).orElseThrow();
        User secondCopy = userRepository.findById(user.getId()).orElseThrow();

        firstCopy.setStatus(AccountStatus.ACTIVE);
        userRepository.saveAndFlush(firstCopy);

        secondCopy.setStatus(AccountStatus.SUSPENDED);
        assertThatThrownBy(() -> userRepository.saveAndFlush(secondCopy))
                .isInstanceOf(ObjectOptimisticLockingFailureException.class);

        TransactionTemplate txTemplate = new TransactionTemplate(transactionManager);
        assertThatThrownBy(() -> txTemplate.executeWithoutResult(status -> {
            userRepository.saveAndFlush(new User("rollback@equimeal.lk", "$2a$10$hash6", UserRole.BENEFICIARY));
            throw new IllegalStateException("Simulated failure for rollback check");
        })).isInstanceOf(IllegalStateException.class);

        assertThat(userRepository.existsByEmailIgnoreCase("rollback@equimeal.lk")).isFalse();
    }

    @Test
    void noDefaultAdministratorAccountIsSeededByMigrations() throws SQLException {
        try (Connection conn = dataSource.getConnection();
                PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) FROM users");
                ResultSet rs = ps.executeQuery()) {
            rs.next();
            long userCount = rs.getLong(1);
            assertThat(userRepository.countByRoleAndStatus(UserRole.ADMIN, AccountStatus.ACTIVE)).isZero();
            assertThat(userCount).isGreaterThanOrEqualTo(0);
        }
    }

    private interface StatementBinder {
        void bind(PreparedStatement ps) throws SQLException;
    }

    private void assertSqlCheckViolation(Connection conn, String sql) {
        assertSqlCheckViolation(conn, sql, ps -> {});
    }

    private void assertSqlCheckViolation(Connection conn, String sql, StatementBinder binder) {
        assertThatThrownBy(() -> {
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                binder.bind(ps);
                ps.executeUpdate();
            }
        }).isInstanceOf(SQLException.class);
    }
}
