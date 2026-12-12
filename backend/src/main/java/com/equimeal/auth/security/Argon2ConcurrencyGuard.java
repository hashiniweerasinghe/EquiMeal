package com.equimeal.auth.security;

import com.equimeal.auth.exception.RateLimitExceededException;
import com.equimeal.common.config.AppProperties;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;
import org.springframework.stereotype.Component;

/**
 * Bounds concurrent Argon2id hash/verify executions so concurrent authentication bursts
 * cannot exhaust JVM memory or CPU capacity.
 */
@Component
public class Argon2ConcurrencyGuard {

    private static final long ACQUIRE_TIMEOUT_MS = 2000L;

    private final Semaphore permits;

    public Argon2ConcurrencyGuard(AppProperties appProperties) {
        int maxConcurrent = appProperties.security().argon2().maxConcurrentOperations();
        this.permits = new Semaphore(maxConcurrent, true);
    }

    public <T> T execute(Supplier<T> operation) {
        boolean acquired = false;
        try {
            acquired = permits.tryAcquire(ACQUIRE_TIMEOUT_MS, TimeUnit.MILLISECONDS);
            if (!acquired) {
                throw new RateLimitExceededException(
                        2L,
                        "Authentication service is temporarily busy. Please try again shortly."
                );
            }
            return operation.get();
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new RateLimitExceededException(
                    2L,
                    "Authentication request was interrupted. Please try again."
            );
        } finally {
            if (acquired) {
                permits.release();
            }
        }
    }
}
