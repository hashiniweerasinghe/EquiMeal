package com.equimeal.auth.dto;

import com.equimeal.common.enums.AccountStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Administrative lifecycle update payload enforcing audit reasons and active-admin protections.
 */
public record AdminAccountStatusRequest(
        @NotNull(message = "Account status is required")
        AccountStatus status,

        @Size(max = 500, message = "Reason must not exceed 500 characters")
        String reason
) {}
