package com.equimeal.auth.dto;

import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.VerificationStatus;
import java.time.Instant;

/**
 * Confirmation payload after successful email verification (no session tokens issued).
 */
public record VerifyEmailResponse(
        String status,
        String message,
        AccountStatus accountStatus,
        VerificationStatus approvalStatus,
        boolean adminApprovalRequired,
        Instant timestamp
) {}
