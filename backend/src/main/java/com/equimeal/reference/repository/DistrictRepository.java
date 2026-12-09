package com.equimeal.reference.repository;

import com.equimeal.reference.entity.District;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DistrictRepository extends JpaRepository<District, Short> {

    Optional<District> findByCode(String code);

    Optional<District> findByNameEnIgnoreCase(String nameEn);

    List<District> findAllByOrderByNameEnAsc();
}
