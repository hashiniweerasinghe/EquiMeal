package com.equimeal.auth.dto;

import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.LocaleCode;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import java.util.UUID;

/**
 * Safe authenticated user profile returned by {@code GET /api/v1/auth/me} and auth responses.
 * Excludes password hashes, refresh token hashes, security tokens, and audit internals.
 */
public record CurrentUserResponse(
        UUID userId,
        String email,
        String fullName,
        String firstName,
        String lastName,
        UserRole role,
        AccountStatus status,
        boolean emailVerified,
        VerificationStatus approvalStatus,
        boolean operationallyApproved,
        LocaleCode preferredLocale
) {
    public static CurrentUserResponse from(
            UUID userId,
            String email,
            String fullName,
            UserRole role,
            AccountStatus status,
            boolean emailVerified,
            VerificationStatus approvalStatus,
            boolean operationallyApproved,
            LocaleCode preferredLocale
    ) {
        String safeFullName = fullName == null ? "" : fullName.trim();
        String firstName = safeFullName;
        String lastName = "";
        int splitIndex = safeFullName.indexOf(' ');
        if (splitIndex > 0) {
            firstName = safeFullName.substring(0, splitIndex).trim();
            lastName = safeFullName.substring(splitIndex + 1).trim();
        }
        return new CurrentUserResponse(
                userId,
                email,
                safeFullName,
                firstName,
                lastName,
                role,
                status,
                emailVerified,
                approvalStatus,
                operationallyApproved,
                preferredLocale
        );
    }
}
