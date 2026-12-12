package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.dto.AdminAccountActionResponse;
import com.equimeal.auth.repository.RefreshTokenRepository;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.common.exception.BusinessException;
import com.equimeal.common.exception.ResourceNotFoundException;
import com.equimeal.user.entity.NgoProfile;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.VolunteerProfile;
import com.equimeal.user.repository.NgoProfileRepository;
import com.equimeal.user.repository.UserRepository;
import com.equimeal.user.repository.VolunteerProfileRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Reusable administrative governance service for NGO/volunteer verification approvals
 * and account status transitions, protecting against mass assignment and last-admin removal.
 */
@Service
public class AdminAccountGovernanceService {

    private final UserRepository userRepository;
    private final NgoProfileRepository ngoProfileRepository;
    private final VolunteerProfileRepository volunteerProfileRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuditService auditService;
    private final Clock clock;

    @Autowired
    public AdminAccountGovernanceService(
            UserRepository userRepository,
            NgoProfileRepository ngoProfileRepository,
            VolunteerProfileRepository volunteerProfileRepository,
            RefreshTokenRepository refreshTokenRepository,
            AuditService auditService
    ) {
        this(
                userRepository,
                ngoProfileRepository,
                volunteerProfileRepository,
                refreshTokenRepository,
                auditService,
                Clock.systemUTC()
        );
    }

    public AdminAccountGovernanceService(
            UserRepository userRepository,
            NgoProfileRepository ngoProfileRepository,
            VolunteerProfileRepository volunteerProfileRepository,
            RefreshTokenRepository refreshTokenRepository,
            AuditService auditService,
            Clock clock
    ) {
        this.userRepository = userRepository;
        this.ngoProfileRepository = ngoProfileRepository;
        this.volunteerProfileRepository = volunteerProfileRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.auditService = auditService;
        this.clock = clock;
    }

    @Transactional
    public AdminAccountActionResponse reviewNgoVerification(
            UUID actorAdminId,
            UUID targetUserId,
            VerificationStatus decision,
            String reason,
            String clientIp
    ) {
        validateApprovalDecision(decision, reason);
        User admin = loadAdminActor(actorAdminId);
        User target = userRepository.findLockedById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Target user not found"));
        if (target.getRole() != UserRole.NGO) {
            throw new BusinessException("Target account is not an NGO user.", HttpStatus.BAD_REQUEST, "INVALID_ROLE_TARGET");
        }
        NgoProfile profile = ngoProfileRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found"));

        Instant now = clock.instant();
        profile.setVerificationStatus(decision);
        profile.setVerifiedBy(admin);
        profile.setVerifiedAt(now);
        profile.setRejectionReason(decision == VerificationStatus.REJECTED ? reason.trim() : null);
        ngoProfileRepository.saveAndFlush(profile);

        if (decision == VerificationStatus.REJECTED) {
            refreshTokenRepository.revokeAllForUser(targetUserId, now);
        }

        auditService.recordWithinCurrentTransaction(
                admin,
                "ADMIN_NGO_VERIFICATION_UPDATED",
                "NGO_PROFILE",
                targetUserId,
                Map.of(
                        "decision", decision.name(),
                        "hasReason", reason != null && !reason.isBlank()
                ),
                clientIp
        );

        return new AdminAccountActionResponse(
                targetUserId,
                target.getRole(),
                target.getStatus(),
                profile.getVerificationStatus(),
                now
        );
    }

    @Transactional
    public AdminAccountActionResponse reviewVolunteerVerification(
            UUID actorAdminId,
            UUID targetUserId,
            VerificationStatus decision,
            String reason,
            String clientIp
    ) {
        validateApprovalDecision(decision, reason);
        User admin = loadAdminActor(actorAdminId);
        User target = userRepository.findLockedById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Target user not found"));
        if (target.getRole() != UserRole.VOLUNTEER) {
            throw new BusinessException(
                    "Target account is not a Volunteer user.",
                    HttpStatus.BAD_REQUEST,
                    "INVALID_ROLE_TARGET"
            );
        }
        VolunteerProfile profile = volunteerProfileRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Volunteer profile not found"));

        Instant now = clock.instant();
        profile.setVerificationStatus(decision);
        profile.setVerifiedBy(admin);
        profile.setVerifiedAt(now);
        profile.setRejectionReason(decision == VerificationStatus.REJECTED ? reason.trim() : null);
        volunteerProfileRepository.saveAndFlush(profile);

        if (decision == VerificationStatus.REJECTED) {
            refreshTokenRepository.revokeAllForUser(targetUserId, now);
        }

        auditService.recordWithinCurrentTransaction(
                admin,
                "ADMIN_VOLUNTEER_VERIFICATION_UPDATED",
                "VOLUNTEER_PROFILE",
                targetUserId,
                Map.of(
                        "decision", decision.name(),
                        "hasReason", reason != null && !reason.isBlank()
                ),
                clientIp
        );

        return new AdminAccountActionResponse(
                targetUserId,
                target.getRole(),
                target.getStatus(),
                profile.getVerificationStatus(),
                now
        );
    }

    @Transactional
    public AdminAccountActionResponse updateAccountStatus(
            UUID actorAdminId,
            UUID targetUserId,
            AccountStatus newStatus,
            String reason,
            String clientIp
    ) {
        if (newStatus == AccountStatus.PENDING_VERIFICATION) {
            throw new BusinessException(
                    "Cannot manually revert an account to PENDING_VERIFICATION.",
                    HttpStatus.BAD_REQUEST,
                    "INVALID_STATUS_TRANSITION"
            );
        }
        boolean restrictive = newStatus == AccountStatus.SUSPENDED || newStatus == AccountStatus.DEACTIVATED;
        if (restrictive && (reason == null || reason.trim().length() < 5)) {
            throw new BusinessException(
                    "A reason of at least 5 characters is required for account suspension or deactivation.",
                    HttpStatus.BAD_REQUEST,
                    "REASON_REQUIRED"
            );
        }

        User admin = loadAdminActor(actorAdminId);
        User target = userRepository.findLockedById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Target user not found"));

        if (target.getRole() == UserRole.ADMIN
                && target.getStatus() == AccountStatus.ACTIVE
                && newStatus != AccountStatus.ACTIVE) {
            List<User> activeAdmins = userRepository.findLockedByRoleAndStatus(UserRole.ADMIN, AccountStatus.ACTIVE);
            if (activeAdmins.size() <= 1) {
                throw new BusinessException(
                        "Cannot suspend or deactivate the last active administrator account.",
                        HttpStatus.CONFLICT,
                        "LAST_ACTIVE_ADMIN_PROTECTED"
                );
            }
        }

        AccountStatus previousStatus = target.getStatus();
        Instant now = clock.instant();
        if (newStatus == AccountStatus.ACTIVE && !target.isEmailVerified()) {
            throw new BusinessException(
                    "Cannot activate an account whose email address has not been verified.",
                    HttpStatus.BAD_REQUEST,
                    "EMAIL_VERIFICATION_REQUIRED"
            );
        }

        target.setStatus(newStatus);
        target = userRepository.saveAndFlush(target);

        int revokedSessions = 0;
        if (restrictive) {
            revokedSessions = refreshTokenRepository.revokeAllForUser(targetUserId, now);
        }

        auditService.recordWithinCurrentTransaction(
                admin,
                "ADMIN_ACCOUNT_STATUS_UPDATED",
                "USER",
                targetUserId,
                Map.of(
                        "previousStatus", previousStatus.name(),
                        "newStatus", newStatus.name(),
                        "revokedSessions", revokedSessions,
                        "hasReason", reason != null && !reason.isBlank()
                ),
                clientIp
        );

        return new AdminAccountActionResponse(
                targetUserId,
                target.getRole(),
                target.getStatus(),
                resolveCurrentApproval(target),
                now
        );
    }

    private User loadAdminActor(UUID actorAdminId) {
        User admin = userRepository.findById(actorAdminId)
                .orElseThrow(() -> new ResourceNotFoundException("Administrator actor not found"));
        if (admin.getRole() != UserRole.ADMIN || admin.getStatus() != AccountStatus.ACTIVE) {
            throw new BusinessException("Active administrator role required.", HttpStatus.FORBIDDEN, "ACCESS_DENIED");
        }
        return admin;
    }

    private static void validateApprovalDecision(VerificationStatus decision, String reason) {
        if (decision != VerificationStatus.VERIFIED && decision != VerificationStatus.REJECTED) {
            throw new BusinessException(
                    "Administrative review decision must be VERIFIED or REJECTED.",
                    HttpStatus.BAD_REQUEST,
                    "INVALID_VERIFICATION_DECISION"
            );
        }
        if (decision == VerificationStatus.REJECTED && (reason == null || reason.trim().length() < 5)) {
            throw new BusinessException(
                    "A rejection reason of at least 5 characters is required.",
                    HttpStatus.BAD_REQUEST,
                    "REASON_REQUIRED"
            );
        }
    }

    private VerificationStatus resolveCurrentApproval(User user) {
        if (user.getRole() == UserRole.NGO) {
            return ngoProfileRepository.findById(user.getId())
                    .map(NgoProfile::getVerificationStatus)
                    .orElse(VerificationStatus.PENDING);
        }
        if (user.getRole() == UserRole.VOLUNTEER) {
            return volunteerProfileRepository.findById(user.getId())
                    .map(VolunteerProfile::getVerificationStatus)
                    .orElse(VerificationStatus.PENDING);
        }
        return VerificationStatus.VERIFIED;
    }
}
