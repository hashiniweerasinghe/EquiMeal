package com.equimeal.auth.service;

import com.equimeal.common.config.AppProperties;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Scheduled maintenance job pruning expired refresh and security tokens strictly
 * after their replay-detection and audit retention window elapses.
 */
@Component
@EnableScheduling
public class TokenCleanupScheduler {

    private static final Logger log = LoggerFactory.getLogger(TokenCleanupScheduler.class);

    private final RefreshTokenService refreshTokenService;
    private final EmailVerificationService emailVerificationService;
    private final Duration refreshReplayRetentionWindow;
    private final Duration verificationRetentionWindow = Duration.ofDays(7);

    public TokenCleanupScheduler(
            RefreshTokenService refreshTokenService,
            EmailVerificationService emailVerificationService,
            AppProperties appProperties
    ) {
        this.refreshTokenService = refreshTokenService;
        this.emailVerificationService = emailVerificationService;
        this.refreshReplayRetentionWindow = Duration.ofSeconds(
                appProperties.security().session().absoluteSessionLifetimeSeconds()
        );
    }

    @Scheduled(cron = "${app.security.cleanup-cron:0 0 3 * * *}")
    public void cleanupExpiredTokens() {
        long deletedRefresh = refreshTokenService.cleanupExpiredBeyondRetention(refreshReplayRetentionWindow);
        long deletedVerification = emailVerificationService.cleanupExpiredVerificationTokens(verificationRetentionWindow);
        if (deletedRefresh > 0 || deletedVerification > 0) {
            log.info(
                    "Cleaned expired auth tokens beyond retention (refreshDeleted={}, verificationDeleted={})",
                    deletedRefresh,
                    deletedVerification
            );
        }
    }
}
