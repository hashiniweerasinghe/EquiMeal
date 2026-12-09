package com.equimeal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class EquiMealBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(EquiMealBackendApplication.class, args);
    }
}
