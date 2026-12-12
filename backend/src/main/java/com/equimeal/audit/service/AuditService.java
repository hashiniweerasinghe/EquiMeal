package com.equimeal.audit.service;

import com.equimeal.audit.entity.AuditLog;
import com.equimeal.audit.repository.AuditLogRepository;
import com.equimeal.user.entity.User;
import com.equimeal.user.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Records structured security and administrative audit events while excluding raw credentials and tokens.
 */
@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    /**
     * Persists an audit entry in the caller's active transaction (e.g. newly registered user).
     */
    @Transactional(propagation = Propagation.REQUIRED)
    public void recordWithinCurrentTransaction(
            User actor,
            String action,
            String entityType,
            UUID entityId,
            Map<String, Object> metadata,
            String ipAddress
    ) {
        auditLogRepository.save(new AuditLog(actor, action, entityType, entityId, metadata, normalizeIp(ipAddress)));
    }

    /**
     * Persists a security event in an isolated transaction so rejections or duplicate-email attempts
     * survive outer transaction rollbacks.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordIndependentEvent(
            UUID actorId,
            String action,
            String entityType,
            UUID entityId,
            Map<String, Object> metadata,
            String ipAddress
    ) {
        User actor = actorId == null ? null : userRepository.getReferenceById(actorId);
        auditLogRepository.save(new AuditLog(actor, action, entityType, entityId, metadata, normalizeIp(ipAddress)));
    }

    /**
     * Computes a non-reversible truncated SHA-256 hex digest for correlating security events
     * without storing raw email PII inside anonymous audit metadata.
     */
    public static String hashIdentifierPrefix(String normalizedValue) {
        if (normalizedValue == null || normalizedValue.isBlank()) {
            return "unknown";
        }
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(normalizedValue.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, 16);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }

    private static String normalizeIp(String ipAddress) {
        if (ipAddress == null || ipAddress.isBlank()) {
            return null;
        }
        String trimmed = ipAddress.trim();
        return trimmed.length() > 45 ? trimmed.substring(0, 45) : trimmed;
    }
}
