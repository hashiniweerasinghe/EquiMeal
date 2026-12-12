package com.equimeal.reference.controller;

import com.equimeal.reference.dto.DistrictResponse;
import com.equimeal.reference.repository.DistrictRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Exposes public Sri Lankan reference lists needed during registration and discovery.
 */
@RestController
@RequestMapping("/api/v1/districts")
@Tag(name = "Reference Data", description = "Sri Lankan administrative district reference endpoints")
public class DistrictController {

    private final DistrictRepository districtRepository;

    public DistrictController(DistrictRepository districtRepository) {
        this.districtRepository = districtRepository;
    }

    @GetMapping
    @Operation(summary = "List all 25 Sri Lankan administrative districts ordered alphabetically")
    public ResponseEntity<List<DistrictResponse>> listDistricts() {
        List<DistrictResponse> districts = districtRepository.findAllByOrderByNameEnAsc().stream()
                .map(DistrictResponse::from)
                .toList();
        return ResponseEntity.ok(districts);
    }
}
