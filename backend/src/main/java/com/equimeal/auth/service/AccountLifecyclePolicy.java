package com.equimeal.auth.service;

import com.equimeal.auth.dto.LoginFoundationResult;
import com.equimeal.auth.exception.AccountLifecycleException;
import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.user.entity.NgoProfile;
import com.equimeal.user.entity.User;
import com.equimeal.user.entity.VolunteerProfile;
import com.equimeal.user.repository.NgoProfileRepository;
import com.equimeal.user.repository.VolunteerProfileRepository;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Evaluates user lifecycle state and role-specific administrator approval gates.
 */
@Component
public class AccountLifecyclePolicy {

    private final NgoProfileRepository ngoProfileRepository;
    private final VolunteerProfileRepository volunteerProfileRepository;

    public AccountLifecyclePolicy(
            NgoProfileRepository ngoProfileRepository,
            VolunteerProfileRepository volunteerProfileRepository
    ) {
        this.ngoProfileRepository = ngoProfileRepository;
        this.volunteerProfileRepository = volunteerProfileRepository;
    }

    public LoginFoundationResult evaluateForLogin(User user) {
        if (user.getStatus() == AccountStatus.DEACTIVATED) {
            throw new AccountLifecycleException(
                    HttpStatus.FORBIDDEN,
                    "ACCOUNT_DEACTIVATED",
                    "This account has been deactivated."
            );
        }
        if (user.getStatus() == AccountStatus.SUSPENDED) {
            throw new AccountLifecycleException(
                    HttpStatus.FORBIDDEN,
                    "ACCOUNT_SUSPENDED",
                    "This account is currently suspended."
            );
        }
        if (!user.isEmailVerified() || user.getStatus() == AccountStatus.PENDING_VERIFICATION) {
            throw new AccountLifecycleException(
                    HttpStatus.FORBIDDEN,
                    "EMAIL_NOT_VERIFIED",
                    "Please verify your email address before signing in."
            );
        }
        if (user.getStatus() != AccountStatus.ACTIVE) {
            throw new AccountLifecycleException(
                    HttpStatus.FORBIDDEN,
                    "ACCOUNT_UNAVAILABLE",
                    "This account is not eligible to sign in."
            );
        }

        VerificationStatus approvalStatus = resolveOperationalApprovalStatus(user);
        boolean operationallyApproved = isOperationallyApproved(user.getRole(), approvalStatus);

        return new LoginFoundationResult(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                user.getStatus(),
                user.isEmailVerified(),
                approvalStatus,
                operationallyApproved
        );
    }

    public void assertOperationallyApproved(LoginFoundationResult result) {
        if (result == null || !result.operationallyApproved()) {
            throw new AccountLifecycleException(
                    HttpStatus.FORBIDDEN,
                    "ADMIN_APPROVAL_REQUIRED",
                    "Administrator approval is required before performing operational actions for this role."
            );
        }
    }

    private VerificationStatus resolveOperationalApprovalStatus(User user) {
        if (user.getRole() == UserRole.NGO) {
            Optional<NgoProfile> ngoProfile = ngoProfileRepository.findById(user.getId());
            return ngoProfile.map(NgoProfile::getVerificationStatus).orElse(VerificationStatus.PENDING);
        }
        if (user.getRole() == UserRole.VOLUNTEER) {
            Optional<VolunteerProfile> volunteerProfile = volunteerProfileRepository.findById(user.getId());
            return volunteerProfile.map(VolunteerProfile::getVerificationStatus).orElse(VerificationStatus.PENDING);
        }
        return VerificationStatus.VERIFIED;
    }

    private static boolean isOperationallyApproved(UserRole role, VerificationStatus approvalStatus) {
        if (role == UserRole.NGO || role == UserRole.VOLUNTEER) {
            return approvalStatus == VerificationStatus.VERIFIED;
        }
        return true;
    }
}
