package com.equimeal.auth.security;

import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.UserRole;
import com.equimeal.common.enums.VerificationStatus;
import java.util.UUID;

/**
 * Authenticated user principal resolved dynamically from trusted backend database state.
 */
public record EquiMealUserPrincipal(
        UUID userId,
        String email,
        UserRole role,
        AccountStatus status,
        boolean emailVerified,
        VerificationStatus approvalStatus,
        boolean operationallyApproved,
        UUID sessionFamilyId
) {}
