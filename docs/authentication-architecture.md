# EquiMeal — Authentication Architecture & Security Design

**Status:** Phase 06 Complete — End-to-End Authentication, Password Reset, RBAC, Admin Verification & Frontend Session Integration Implemented and Verified  
**Next Phase:** Phase 07 — User Profiles and Role-Based Operational Dashboards

---

## 1. Architecture Summary

EquiMeal implements a stateless, defense-in-depth authentication and email-verification system inside the modular monolith (`com.equimeal.auth`, `com.equimeal.user`, `com.equimeal.audit`, `com.equimeal.notification.email`, `com.equimeal.common.security`):

- **Password Hashing:** `Argon2PasswordEncoder` backed by Bouncy Castle (`org.bouncycastle:bcprov-jdk18on:1.87`), parameterized via `app.security.argon2.*` (`saltLength=16`, `hashLength=32`, `parallelism=1`, `memoryKb=19456` / 19 MiB, `iterations=2`) and protected against concurrent memory exhaustion by `Argon2ConcurrencyGuard` (fair `Semaphore` bulkhead, `maxConcurrentOperations=16`).
- **Password Validation Policy (OWASP ASVS / NIST SP 800-63B):**
  - `15` to `128` Unicode characters without silent truncation or whitespace trimming.
  - Rejects blank values, trivially repetitive inputs (`<= 2` distinct code points), common weak passphrases, and passwords containing/matching normalized email or full name.
- **Asymmetric JWT Access Tokens (`RS256`):**
  - Built on `spring-boot-starter-security-oauth2-resource-server` (`4.1.3`), `spring-security-oauth2-jose` (`7.1.3`), and `nimbus-jose-jwt` (`10.9.1`).
  - Default access lifetime: `900s` (15 minutes, bounded `60s..3600s`) with `30s` clock-skew allowance (`0s..120s`).
  - Required validated claims ONLY: `iss`, `aud`, `sub` (User UUID), `iat`, `exp`, `jti`, `role`, `sid` (refresh session family UUID). Zero PII, passwords, or refresh tokens inside JWT payloads.
  - Strict verification via `JWSVerificationKeySelector(JWSAlgorithm.RS256, jwkSource)` rejecting `alg=none`, HMAC (`HS256`) confusion, foreign keys, tampered claims, wrong issuer/audience, and expired tokens.
- **Session-Aware Immediate Access-Token Revocation:**
  - `SessionAwareJwtAuthenticationConverter` resolves live `User` state and checks `RefreshTokenRepository.existsByTokenFamilyIdAndRevokedAtIsNullAndExpiresAtAfter(sid, now)` on every bearer-authenticated request.
  - Therefore **logout**, **logout-all**, **refresh-token replay revocation**, **account suspension/deactivation**, and **role changes** immediately invalidate existing unexpired JWT access tokens (`401 UNAUTHORIZED`).

---

## 2. Signing Key Management & Rotation Strategy

- **`JwtKeyManager`:** Parses external PKCS#8 RSA private keys and X.509 RSA public keys (`>= 2048` bits) via `JWT_PRIVATE_KEY_PEM` / `JWT_PRIVATE_KEY_LOCATION` and optional `JWT_PUBLIC_KEY_PEM` / `JWT_PUBLIC_KEY_LOCATION`.
- **Production Fail-Fast:** When Spring profile `prod` is active, startup immediately fails if `allowEphemeralDevKey=true`, private signing key is missing, `cookieSecure=false`, `frontendBaseUrl` is not HTTPS, `email.provider=noop`, or `RESEND_API_KEY` is blank.
- **Non-Production Dev/Test Keys:** In `dev` / automated tests only, `JwtKeyManager` may generate an isolated in-memory ephemeral 2048-bit RSA `KeyPair` (`allow-ephemeral-dev-key: true`) when no key file is supplied.
- **Key Rotation (`kid`):** Active signing key carries `app.security.jwt.key-id` (`equimeal-rs256-v1`). Retiring public keys can remain verifiable during token expiry overlap via `app.security.jwt.additional-public-keys.<old-kid>`.

---

## 3. Refresh Token Lifecycle, Rotation & Replay Detection

- **Opaque Refresh Token Generation:** `SecurityTokenGenerator` produces 256-bit `SecureRandom` Base64URL tokens; only the 64-character SHA-256 hex digest is persisted in `refresh_tokens`.
- **Lifetimes:** Default `7 days` (`604800s`, bounded `300s..2592000s`) per rotated token, capped strictly by `absoluteSessionLifetimeSeconds` (`30 days` default = `2592000s`, computed from earliest `created_at` in `token_family_id`).
- **Concurrency-Safe Rotation (`POST /api/v1/auth/refresh`):**
  - Uses `SELECT ... FOR UPDATE` (`@Lock(LockModeType.PESSIMISTIC_WRITE)`) to serialize concurrent refreshes against the same token hash.
  - Valid active tokens are marked `revoked_at = now`, linked to replacement token via `replaced_by_token_id`, and rotated atomically.
- **Token-Family Replay Detection & Transaction Safety:**
  - If a previously rotated (`revoked_at != null`) refresh token is presented, `RefreshTokenPersistenceService` throws outside-tx failure metadata and `RefreshTokenService` calls `RefreshTokenRevocationService.revokeFamilyCommitted(...)` (`Propagation.REQUIRES_NEW` strictly after row locks release) so the entire `token_family_id` revocation persists in PostgreSQL even while HTTP `401 REFRESH_TOKEN_REUSE_DETECTED` and a cleared cookie (`Max-Age=0`) are returned.
  - **Future Frontend Single-Flight Refresh Requirement:** Next.js auth clients (Phase 06.6) must wrap `/api/v1/auth/refresh` with an in-memory promise lock (and cross-tab mutex/BroadcastChannel coordination) so concurrent API `401` retries or tabs share one refresh request instead of triggering replay detection.
- **Retention Cleanup:** `TokenCleanupScheduler` purges expired refresh tokens only past the replay-retention window (`absoluteSessionLifetimeSeconds`), preserving active family history.

---

## 4. Cookie, CSRF, Origin & CORS Controls

- **Refresh Cookie (`AuthCookieService`):** Host-only (no `Domain`), `HttpOnly`, `SameSite=Lax`, narrow `Path=/api/v1/auth`, `Secure=true` in production (`false` only on explicit `dev` HTTP). Cleared with matching `Path=/api/v1/auth`, `Max-Age=0`.
- **Cross-Origin Deployment Note:** Next.js access tokens live strictly in browser memory (never `localStorage`/`sessionStorage`). In cross-origin deployments (`equimeal.vercel.app` -> `api.equimeal.onrender.com`), HTTPS + explicit `CORS_ALLOWED_ORIGINS` + `allowCredentials=true` + `GET /api/v1/auth/csrf` are required; if third-party cookie restrictions affect cross-site deployments, custom API subdomain (`api.equimeal.lk`) or Next.js BFF proxy should be used with `SameSite=Lax` vs `SameSite=None; Secure`.
- **CSRF Protection (`SecurityConfig`):** `CookieCsrfTokenRepository.withHttpOnlyFalse()` (`XSRF-TOKEN` / `X-XSRF-TOKEN`) + `CsrfTokenRequestAttributeHandler` explicitly guards `POST /api/v1/auth/login`, `/refresh`, `/logout`, and `/logout-all`; `GET /api/v1/auth/csrf` bootstraps the token JSON + cookie for browser SPAs.
- **Origin & Fetch Metadata (`TrustedOriginFilter`):** Runs ahead of `CorsFilter` on state-changing `/api/v1/auth/**` requests to reject untrusted `Origin`, `"null"` origin, untrusted `Referer`, or unpermitted `Sec-Fetch-Site: cross-site` with `403 UNTRUSTED_ORIGIN` JSON + audit event.
- **CORS (`CorsConfig`):** Strict explicit origin allowlist (never `*` with credentials), `allowCredentials=true`, explicit methods, and allowed headers including `Authorization`, `Content-Type`, `Accept`, `Accept-Language`, and `X-XSRF-TOKEN`.
- **Cache Headers:** Auth endpoints and auth errors emit `Cache-Control: no-store` and `Pragma: no-cache`.

---

## 5. Email Delivery & Verification Lifecycle

- **Provider-Independent Abstraction (`EmailSender`):**
  - `ResendEmailSender` (`app.email.provider=resend`): Production HTTPS `RestClient` adapter (`POST /emails`, Bearer API key, explicit 5s timeouts). Startup fails fast in `prod` if `RESEND_API_KEY` is missing.
  - `SmtpEmailSender` (`app.email.provider=smtp`): Development SMTP adapter via Spring `JavaMailSender`, ready for optional local **Mailpit** (`docker compose --profile dev-mail up -d`, `127.0.0.1:1025` SMTP / `127.0.0.1:8025` UI). `management.health.mail.enabled=false` ensures optional Mailpit does not degrade `/actuator/health`.
  - `DevelopmentNoopEmailSender` (`app.email.provider=noop`): Local/CI non-prod fallback logging redacted email hash prefixes only (never raw tokens or URLs); forbidden in `prod`.
- **Post-Commit Delivery:** Raw 256-bit verification tokens exist strictly in memory inside `VerificationEmailRequestedEvent` handled by `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`. Rolled-back transactions send zero email. Delivery errors are audited (`AUTH_VERIFICATION_EMAIL_FAILED`) without corrupting account creation.
- **Verification Template (`VerificationEmailTemplateRenderer`):** Branded HTML (`#14532D`, `#15803D`, `#DCFCE7`, `#F8FAF7`, escaped display names) + plain-text fallback linking to `{FRONTEND_BASE_URL}/verify-email#token=<rawToken>` (URL fragment reduces server log and `Referer` leakage; zero third-party tracking).
- **Atomic Single-Use Consumption (`POST /api/v1/auth/verify-email`):** Rejects GET auto-consumption; uses `PESSIMISTIC_WRITE` row lock (`used_at` transition); sets `email_verified=true` and `PENDING_VERIFICATION -> ACTIVE` while preserving `PENDING` admin approval on `ngo_profiles` and `volunteer_profiles`; restricted (`SUSPENDED`/`DEACTIVATED`) accounts remain blocked; does not auto-issue login tokens.
- **Resend Protection (`POST /api/v1/auth/resend-verification`):** Uniform `202 Accepted` for unknown, verified, throttled, or eligible accounts; per-user row lock + PostgreSQL timestamps enforce `60s` cooldown, `3/hr`, `6/day`, and invalidation of superseded unused tokens; recovers earlier failed/undelivered registrations cleanly.

---

## 6. Known Limitations & Planned Next Scope

- **Rate Limiter Scope:** `AuthRateLimiter` uses bounded in-memory sliding/fixed windows (`maxTrackedBuckets=10000`, nearest-expiry eviction). Multi-instance horizontal scaling should migrate IP buckets to distributed Redis/Bucket4j in later hardening.
- **Deferred Scope & Open Verification Items:**
  - Domain feature controllers (`donations`, `requests`, `matching`, `deliveries`) and Admin governance workbench UI are planned for Phase 07+.
  - Legacy browsers without `Web Locks API` (`supportsCrossTabRefreshLock() === false`) fall back strictly to in-tab promise serialization (`withRefreshSerialization`), skip automatic reactive cross-tab `/refresh` calls on `SESSION_UPDATED`, and rely cleanly on server-side replay detection (failing closed) if simultaneous cross-tab rotations ever occur.
  - Manual Windows Narrator/NVDA screen-reader audio walkthrough and manual `200%` browser zoom verification remain open alongside automated WCAG/accessibility checks.

---

## 7. Password Reset, Backend RBAC & Frontend Integration (Phase 06.5–06.9)

- **Secure Password Reset (`PasswordResetService`):**
  - `POST /api/v1/auth/forgot-password` returns uniform `202 Accepted`, sends `{FRONTEND_BASE_URL}/reset-password#token=<rawToken>` (`30m` default TTL, bounded `5..120m`) strictly `AFTER_COMMIT` for `ACTIVE` email-verified accounts, and enforces IP limits + DB per-user `60s` cooldown / `3/hr` / `5/day` caps while superseding older unused tokens.
  - `POST /api/v1/auth/reset-password` acquires a `PESSIMISTIC_WRITE` row lock, enforces `PasswordPolicyValidator`, hashes via `Argon2ConcurrencyGuard`, revokes all `refresh_tokens` for the user (immediately invalidating active JWTs), dispatches a security notification email post-commit, and writes `REQUIRES_NEW` audit records.
- **Role-Based Authorization & Admin Governance:**
  - `EquiMealAuthorizationService` (`@equimealAuth`) provides `@PreAuthorize` helpers enforcing active verified status and mandatory `ADMIN` approval for `NGO` and `VOLUNTEER` operational workflows (`canSubmitFoodDonation`, `canSubmitFoodRequest`, `canAccessVolunteerOperationalTasks`, `isAdmin`, `isSelfOrAdmin`).
  - `AdminProvisioningRunner` provisions `ADMIN` accounts strictly via explicit CLI activation (`equimeal.admin.provision.enabled=true`) reading from `System.console().readPassword()` or `EQUIMEAL_ADMIN_PROVISION_PASSWORD`.
  - `AdminAccountGovernanceService` & `AdminAccountController` expose `ADMIN`-only NGO/Volunteer verification decisions and account status transitions with row-locked Last Active Admin Protection (`409 LAST_ACTIVE_ADMIN_PROTECTED`) and forced session revocation.
- **Frontend Auth, Memory-Only Session & Protected Route Architecture (`frontend/src/`):**
  - `auth-storage.ts` keeps short-lived RS256 access tokens exclusively in JavaScript module memory (`localStorage`, `sessionStorage`, IndexedDB, URLs, and JS-readable app cookies remain empty).
  - `csrf.ts` + `api-client.ts` + `auth.service.ts` handle CSRF bootstrapping (`GET /api/v1/auth/csrf`, `X-XSRF-TOKEN`, single-retry on `CSRF_TOKEN_INVALID`), origin checks, typed error mapping (`auth-error.ts`), single-flight refresh retry, `Web Locks` cross-tab refresh serialization (`equimeal_auth_refresh`), and zero-secret `BroadcastChannel` (`equimeal_auth_sync`) logout/session-revoked sync.
  - Auth UI (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`) scrubs `#token=` URL fragments immediately via `window.history.replaceState` and requires explicit user clicks to consume tokens.
  - `ProtectedRoute`, `PendingApprovalView`, `/dashboard`, and `/dashboard/{donor,beneficiary,ngo,volunteer,admin}` enforce authentication, role boundaries, and `NGO`/`VOLUNTEER` pending-admin-approval gates cleanly.
