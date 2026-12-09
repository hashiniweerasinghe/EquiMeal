package com.equimeal.health.service;

import com.equimeal.common.config.AppProperties;
import com.equimeal.health.dto.HealthResponse;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.Instant;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Checks application and PostgreSQL database readiness for operational verification.
 */
@Service
public class HealthService {

    private static final Logger log = LoggerFactory.getLogger(HealthService.class);

    private final AppProperties appProperties;
    private final DataSource dataSource;

    public HealthService(AppProperties appProperties, DataSource dataSource) {
        this.appProperties = appProperties;
        this.dataSource = dataSource;
    }

    public HealthResponse getHealthStatus() {
        boolean dbHealthy = isDatabaseHealthy();
        String overallStatus = dbHealthy ? "UP" : "DEGRADED";
        String databaseStatus = dbHealthy ? "UP" : "DOWN";

        return new HealthResponse(
                appProperties.name(),
                appProperties.tagline(),
                appProperties.phase(),
                overallStatus,
                databaseStatus,
                Instant.now()
        );
    }

    private boolean isDatabaseHealthy() {
        try (Connection connection = dataSource.getConnection()) {
            return connection.isValid(2);
        } catch (SQLException ex) {
            log.warn("Database health check failed: {}", ex.getMessage());
            return false;
        }
    }
}
