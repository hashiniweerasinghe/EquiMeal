package com.equimeal.auth.dto;

import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import java.util.UUID;

/**
 * Verified credential state returned internally before Phase 06.3 token issuance.
 */
public record LoginFoundationResult(
        UUID userId,
        String email,
        UserRole role,
        AccountStatus status,
        boolean emailVerified,
        VerificationStatus operationalApprovalStatus,
        boolean operationallyApproved
) {}
