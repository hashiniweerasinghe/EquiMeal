package com.equimeal.auth.controller;

import com.equimeal.auth.dto.AdminAccountActionResponse;
import com.equimeal.auth.dto.AdminAccountStatusRequest;
import com.equimeal.auth.dto.AdminVerificationDecisionRequest;
import com.equimeal.auth.security.ClientIpResolver;
import com.equimeal.auth.security.EquiMealUserPrincipal;
import com.equimeal.auth.service.AdminAccountGovernanceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Protected administrator governance endpoints for reviewing NGO/Volunteer approvals
 * and managing account lifecycle restrictions.
 */
@RestController
@RequestMapping("/api/v1/admin/accounts")
@PreAuthorize("@equimealAuth.isAdmin(authentication)")
@Tag(name = "Admin Account Governance", description = "Protected administrator approval and account-state management")
public class AdminAccountController {

    private final AdminAccountGovernanceService governanceService;
    private final ClientIpResolver clientIpResolver;

    public AdminAccountController(
            AdminAccountGovernanceService governanceService,
            ClientIpResolver clientIpResolver
    ) {
        this.governanceService = governanceService;
        this.clientIpResolver = clientIpResolver;
    }

    @PatchMapping("/{userId}/ngo-verification")
    @Operation(summary = "Approve or reject an NGO organization profile")
    public ResponseEntity<AdminAccountActionResponse> reviewNgo(
            @PathVariable UUID userId,
            @Valid @RequestBody AdminVerificationDecisionRequest request,
            @AuthenticationPrincipal EquiMealUserPrincipal principal,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(governanceService.reviewNgoVerification(
                principal.userId(),
                userId,
                request.decision(),
                request.reason(),
                clientIpResolver.resolve(httpRequest)
        ));
    }

    @PatchMapping("/{userId}/volunteer-verification")
    @Operation(summary = "Approve or reject a Volunteer onboarding profile")
    public ResponseEntity<AdminAccountActionResponse> reviewVolunteer(
            @PathVariable UUID userId,
            @Valid @RequestBody AdminVerificationDecisionRequest request,
            @AuthenticationPrincipal EquiMealUserPrincipal principal,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(governanceService.reviewVolunteerVerification(
                principal.userId(),
                userId,
                request.decision(),
                request.reason(),
                clientIpResolver.resolve(httpRequest)
        ));
    }

    @PatchMapping("/{userId}/status")
    @Operation(summary = "Activate, suspend, or deactivate a user account with reason and session revocation")
    public ResponseEntity<AdminAccountActionResponse> updateStatus(
            @PathVariable UUID userId,
            @Valid @RequestBody AdminAccountStatusRequest request,
            @AuthenticationPrincipal EquiMealUserPrincipal principal,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(governanceService.updateAccountStatus(
                principal.userId(),
                userId,
                request.status(),
                request.reason(),
                clientIpResolver.resolve(httpRequest)
        ));
    }
}
