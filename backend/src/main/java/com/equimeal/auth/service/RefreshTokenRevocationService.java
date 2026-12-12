package com.equimeal.auth.service;

import com.equimeal.audit.service.AuditService;
import com.equimeal.auth.repository.RefreshTokenRepository;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Executes isolated REQUIRES_NEW security revocations so token-family invalidations
 * persist even when the caller aborts with an authentication exception.
 */
@Service
public class RefreshTokenRevocationService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final AuditService auditService;

    public RefreshTokenRevocationService(
            RefreshTokenRepository refreshTokenRepository,
            AuditService auditService
    ) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.auditService = auditService;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public int revokeFamilyCommitted(
            UUID tokenFamilyId,
            UUID userId,
            String auditAction,
            String reason,
            String clientIp
    ) {
        Instant now = Instant.now();
        int revokedCount = refreshTokenRepository.revokeFamily(tokenFamilyId, now);
        auditService.recordIndependentEvent(
                userId,
                auditAction,
                "REFRESH_TOKEN_FAMILY",
                tokenFamilyId,
                Map.of("reason", reason, "revokedTokens", revokedCount),
                clientIp
        );
        return revokedCount;
    }
}
