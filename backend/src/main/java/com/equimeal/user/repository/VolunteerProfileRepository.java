package com.equimeal.user.repository;

import com.equimeal.common.enums.VerificationStatus;
import com.equimeal.user.entity.VolunteerProfile;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VolunteerProfileRepository extends JpaRepository<VolunteerProfile, UUID> {

    long countByVerificationStatus(VerificationStatus verificationStatus);
}
