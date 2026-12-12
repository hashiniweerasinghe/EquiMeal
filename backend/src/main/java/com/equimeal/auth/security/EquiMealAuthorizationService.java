package com.equimeal.auth.security;

import com.equimeal.common.enums.AccountStatus;
import com.equimeal.common.enums.UserRole;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

/**
 * Reusable method-security authorization service enforced across Spring Security
 * {@code @PreAuthorize} annotations using live database-resolved {@link EquiMealUserPrincipal} state.
 */
@Service("equimealAuth")
public class EquiMealAuthorizationService {

    public boolean isActiveEmailVerified(Authentication authentication) {
        EquiMealUserPrincipal principal = extractPrincipal(authentication);
        return principal != null
                && principal.status() == AccountStatus.ACTIVE
                && principal.emailVerified();
    }

    public boolean isOperationallyApproved(Authentication authentication) {
        EquiMealUserPrincipal principal = extractPrincipal(authentication);
        return isActiveEmailVerified(authentication) && principal.operationallyApproved();
    }

    public boolean isAdmin(Authentication authentication) {
        EquiMealUserPrincipal principal = extractPrincipal(authentication);
        return isActiveEmailVerified(authentication) && principal.role() == UserRole.ADMIN;
    }

    public boolean canSubmitFoodDonation(Authentication authentication) {
        EquiMealUserPrincipal principal = extractPrincipal(authentication);
        return isActiveEmailVerified(authentication) && principal.role() == UserRole.DONOR;
    }

    public boolean canSubmitFoodRequest(Authentication authentication) {
        EquiMealUserPrincipal principal = extractPrincipal(authentication);
        if (!isActiveEmailVerified(authentication)) {
            return false;
        }
        if (principal.role() == UserRole.BENEFICIARY) {
            return true;
        }
        return principal.role() == UserRole.NGO && principal.operationallyApproved();
    }

    public boolean canAccessVolunteerOperationalTasks(Authentication authentication) {
        EquiMealUserPrincipal principal = extractPrincipal(authentication);
        return isActiveEmailVerified(authentication)
                && principal.role() == UserRole.VOLUNTEER
                && principal.operationallyApproved();
    }

    public boolean isSelfOrAdmin(Authentication authentication, java.util.UUID targetUserId) {
        EquiMealUserPrincipal principal = extractPrincipal(authentication);
        if (!isActiveEmailVerified(authentication) || targetUserId == null) {
            return false;
        }
        return principal.role() == UserRole.ADMIN || principal.userId().equals(targetUserId);
    }

    private static EquiMealUserPrincipal extractPrincipal(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }
        Object raw = authentication.getPrincipal();
        return raw instanceof EquiMealUserPrincipal principal ? principal : null;
    }
}
