package com.equimeal.auth.dto;

import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import java.time.Instant;
import java.util.UUID;

/**
 * Confirmation returned after an administrative verification or account-state update.
 */
public record AdminAccountActionResponse(
        UUID targetUserId,
        UserRole role,
        AccountStatus accountStatus,
        VerificationStatus approvalStatus,
        Instant updatedAt
) {}
