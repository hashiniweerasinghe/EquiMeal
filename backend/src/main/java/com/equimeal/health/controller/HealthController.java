package com.equimeal.health.controller;

import com.equimeal.health.dto.HealthResponse;
import com.equimeal.health.service.HealthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public health verification endpoint for Phase 02 connectivity checks.
 */
@RestController
@RequestMapping("/api/v1/health")
@Tag(name = "Health", description = "Service and database readiness endpoints")
public class HealthController {

    private final HealthService healthService;

    public HealthController(HealthService healthService) {
        this.healthService = healthService;
    }

    @GetMapping
    @Operation(summary = "Check EquiMeal backend and database readiness")
    public ResponseEntity<HealthResponse> getHealth() {
        return ResponseEntity.ok(healthService.getHealthStatus());
    }
}
