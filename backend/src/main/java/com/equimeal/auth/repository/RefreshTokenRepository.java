package com.equimeal.auth.repository;

import com.equimeal.auth.entity.RefreshToken;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT rt FROM RefreshToken rt JOIN FETCH rt.user WHERE rt.tokenHash = :tokenHash")
    Optional<RefreshToken> findLockedByTokenHash(@Param("tokenHash") String tokenHash);

    @Query("SELECT MIN(rt.createdAt) FROM RefreshToken rt WHERE rt.tokenFamilyId = :tokenFamilyId")
    Optional<Instant> findFamilyOriginCreatedAt(@Param("tokenFamilyId") UUID tokenFamilyId);

    boolean existsByTokenFamilyIdAndRevokedAtIsNullAndExpiresAtAfter(UUID tokenFamilyId, Instant now);

    List<RefreshToken> findAllByTokenFamilyIdAndRevokedAtIsNull(UUID tokenFamilyId);

    @Modifying
    @Query("UPDATE RefreshToken rt SET rt.revokedAt = :revokedAt WHERE rt.tokenFamilyId = :tokenFamilyId AND rt.revokedAt IS NULL")
    int revokeFamily(@Param("tokenFamilyId") UUID tokenFamilyId, @Param("revokedAt") Instant revokedAt);

    @Modifying
    @Query("UPDATE RefreshToken rt SET rt.revokedAt = :revokedAt WHERE rt.user.id = :userId AND rt.revokedAt IS NULL")
    int revokeAllForUser(@Param("userId") UUID userId, @Param("revokedAt") Instant revokedAt);

    long deleteByExpiresAtBefore(Instant cutoff);
}
