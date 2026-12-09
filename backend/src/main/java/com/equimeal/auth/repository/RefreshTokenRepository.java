package com.equimeal.auth.repository;

import com.equimeal.auth.entity.RefreshToken;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    List<RefreshToken> findAllByTokenFamilyIdAndRevokedAtIsNull(UUID tokenFamilyId);

    long deleteByExpiresAtBefore(Instant cutoff);
}
