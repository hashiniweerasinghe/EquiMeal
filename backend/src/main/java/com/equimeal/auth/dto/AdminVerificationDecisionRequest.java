package com.equimeal.auth.dto;

import com.equimeal.common.enums.VerificationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Administrative decision payload approving or rejecting an NGO or Volunteer profile.
 */
public record AdminVerificationDecisionRequest(
        @NotNull(message = "Verification status is required")
        VerificationStatus decision,

        @Size(max = 500, message = "Reason must not exceed 500 characters")
        String reason
) {}
