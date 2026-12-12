package com.equimeal.auth.service;

import java.io.Console;
import java.util.Arrays;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/**
 * Explicit CLI-gated administrator provisioning runner.
 * Only activates when {@code equimeal.admin.provision.enabled=true} is passed explicitly by an operator;
 * never runs during ordinary backend startup or tests and never reads passwords from command arguments.
 */
@Component
@ConditionalOnProperty(name = "equimeal.admin.provision.enabled", havingValue = "true")
public class AdminProvisioningRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminProvisioningRunner.class);

    private final AdminProvisioningService adminProvisioningService;
    private final Environment environment;
    private final ConfigurableApplicationContext context;

    public AdminProvisioningRunner(
            AdminProvisioningService adminProvisioningService,
            Environment environment,
            ConfigurableApplicationContext context
    ) {
        this.adminProvisioningService = adminProvisioningService;
        this.environment = environment;
        this.context = context;
    }

    @Override
    public void run(ApplicationArguments args) {
        String email = environment.getProperty("equimeal.admin.provision.email");
        String fullName = environment.getProperty("equimeal.admin.provision.full-name", "EquiMeal Administrator");
        String districtCode = environment.getProperty("equimeal.admin.provision.district-code", "LK-11");

        char[] passwordChars = readOperatorPassword();
        try {
            String rawPassword = new String(passwordChars);
            UUID adminId = adminProvisioningService.provisionAdmin(email, rawPassword, fullName, districtCode);
            log.info("Provisioned administrator account successfully (userId={}).", adminId);
        } finally {
            Arrays.fill(passwordChars, '\0');
        }

        if ("true".equalsIgnoreCase(environment.getProperty("equimeal.admin.provision.exit-on-complete", "true"))) {
            int exitCode = SpringApplication.exit(context, () -> 0);
            System.exit(exitCode);
        }
    }

    private char[] readOperatorPassword() {
        Console console = System.console();
        if (console != null) {
            char[] entered = console.readPassword("Enter new EquiMeal administrator passphrase (15-128 chars): ");
            if (entered != null && entered.length > 0) {
                return entered;
            }
        }
        String envSecret = System.getenv("EQUIMEAL_ADMIN_PROVISION_PASSWORD");
        if (envSecret != null && !envSecret.isBlank()) {
            return envSecret.toCharArray();
        }
        throw new IllegalStateException(
                "No interactive console password or EQUIMEAL_ADMIN_PROVISION_PASSWORD environment input provided."
        );
    }
}
