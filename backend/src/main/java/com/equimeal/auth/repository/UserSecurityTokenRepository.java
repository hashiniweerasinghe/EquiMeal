package com.equimeal.auth.repository;

import com.equimeal.auth.entity.UserSecurityToken;
import com.equimeal.common.enums.SecurityTokenType;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserSecurityTokenRepository extends JpaRepository<UserSecurityToken, UUID> {

    Optional<UserSecurityToken> findByTokenHashAndTokenType(String tokenHash, SecurityTokenType tokenType);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM UserSecurityToken t JOIN FETCH t.user WHERE t.tokenHash = :tokenHash AND t.tokenType = :tokenType")
    Optional<UserSecurityToken> findLockedByTokenHashAndTokenType(
            @Param("tokenHash") String tokenHash,
            @Param("tokenType") SecurityTokenType tokenType
    );

    Optional<UserSecurityToken> findTopByUserIdAndTokenTypeOrderByCreatedAtDesc(
            UUID userId,
            SecurityTokenType tokenType
    );

    long countByUserIdAndTokenTypeAndCreatedAtAfter(
            UUID userId,
            SecurityTokenType tokenType,
            Instant since
    );

    @Modifying
    @Query("UPDATE UserSecurityToken t SET t.usedAt = :now WHERE t.user.id = :userId AND t.tokenType = :tokenType AND t.usedAt IS NULL")
    int invalidateUnusedTokensForUser(
            @Param("userId") UUID userId,
            @Param("tokenType") SecurityTokenType tokenType,
            @Param("now") Instant now
    );

    long deleteByExpiresAtBefore(Instant cutoff);
}
