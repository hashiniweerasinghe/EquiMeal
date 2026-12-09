package com.equimeal.auth.repository;

import com.equimeal.auth.entity.UserSecurityToken;
import com.equimeal.common.enums.SecurityTokenType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserSecurityTokenRepository extends JpaRepository<UserSecurityToken, UUID> {

    Optional<UserSecurityToken> findByTokenHashAndTokenType(String tokenHash, SecurityTokenType tokenType);

    long deleteByExpiresAtBefore(Instant cutoff);
}
