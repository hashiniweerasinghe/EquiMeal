package com.equimeal.user.repository;

import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.user.entity.DonorProfile;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DonorProfileRepository extends JpaRepository<DonorProfile, UUID> {

    long countByVerificationStatus(VerificationStatus verificationStatus);
}
