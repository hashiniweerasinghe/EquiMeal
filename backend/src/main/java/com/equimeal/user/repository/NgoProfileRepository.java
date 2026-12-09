package com.equimeal.user.repository;

import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.user.entity.NgoProfile;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NgoProfileRepository extends JpaRepository<NgoProfile, UUID> {

    boolean existsByRegistrationNumber(String registrationNumber);

    long countByVerificationStatus(VerificationStatus verificationStatus);
}
