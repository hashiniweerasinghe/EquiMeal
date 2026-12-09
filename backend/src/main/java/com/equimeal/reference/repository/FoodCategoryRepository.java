package com.equimeal.reference.repository;

import com.equimeal.reference.entity.FoodCategory;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodCategoryRepository extends JpaRepository<FoodCategory, Short> {

    Optional<FoodCategory> findByCode(String code);

    List<FoodCategory> findAllByActiveTrueOrderByNameEnAsc();
}
