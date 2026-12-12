package com.equimeal.health.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.equimeal.common.config.AppProperties;
import com.equimeal.health.dto.HealthResponse;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class HealthServiceTest {

    @Mock
    private DataSource dataSource;

    private HealthService healthService;

    @BeforeEach
    void setUp() {
        AppProperties properties = AppProperties.of(
                "EquiMeal",
                "Equal Access. Better Nutrition.",
                "Phase 02",
                new AppProperties.Cors(List.of("http://localhost:3000")),
                AppProperties.Security.withExposeSwagger(true)
        );
        healthService = new HealthService(properties, dataSource);
    }

    @Test
    void returnsUpWhenDatabaseConnectionIsValid() throws SQLException {
        Connection connection = mock(Connection.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.isValid(2)).thenReturn(true);

        HealthResponse response = healthService.getHealthStatus();

        assertThat(response.application()).isEqualTo("EquiMeal");
        assertThat(response.tagline()).isEqualTo("Equal Access. Better Nutrition.");
        assertThat(response.status()).isEqualTo("UP");
        assertThat(response.database()).isEqualTo("UP");
        assertThat(response.timestamp()).isNotNull();
    }

    @Test
    void returnsDegradedWhenDatabaseThrowsException() throws SQLException {
        when(dataSource.getConnection()).thenThrow(new SQLException("Connection refused"));

        HealthResponse response = healthService.getHealthStatus();

        assertThat(response.status()).isEqualTo("DEGRADED");
        assertThat(response.database()).isEqualTo("DOWN");
    }
}
