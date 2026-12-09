package com.equimeal.reference.repository;

import com.equimeal.reference.entity.Allergen;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AllergenRepository extends JpaRepository<Allergen, Short> {

    Optional<Allergen> findByCode(String code);

    List<Allergen> findAllByOrderByNameEnAsc();
}
