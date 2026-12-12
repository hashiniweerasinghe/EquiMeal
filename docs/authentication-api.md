# EquiMeal — Authentication & Governance REST API Reference (Phase 06 Complete)

**Base Path:** `/api/v1/auth`  
**Content Type:** `application/json`  
**Cache Policy:** `Cache-Control: no-store`, `Pragma: no-cache` on all authentication responses  
**Standard Error Envelope:** `ApiErrorResponse` (`timestamp`, `status`, `error`, `code`, `message`, `path`, `fieldErrors`)

---

## 1. Implemented Endpoints Matrix

| Method | Endpoint | Access / Auth | CSRF / Origin Guard | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/auth/csrf` | Public | N/A (bootstraps CSRF cookie + token) | `200 OK` |
| `POST` | `/api/v1/auth/register` | Public (`DONOR`, `BENEFICIARY`, `NGO`, `VOLUNTEER`; rejects `ADMIN`) | Trusted Origin + Rate Limit | `202`, `400`, `403`, `409`, `429` |
| `POST` | `/api/v1/auth/verify-email` | Public (JSON `{ token }`, never GET) | Trusted Origin + Rate Limit | `200`, `400`, `403`, `429` |
| `POST` | `/api/v1/auth/resend-verification` | Public (uniform response) | Trusted Origin + IP Rate Limit + DB Cooldown | `202`, `400`, `403`, `429` |
| `POST` | `/api/v1/auth/login` | Public (credentials verified via Argon2id + lifecycle policy) | Trusted Origin + `X-XSRF-TOKEN` + Rate Limit | `200`, `400`, `401`, `403`, `429` |
| `POST` | `/api/v1/auth/refresh` | `HttpOnly` Refresh Cookie (`equimeal_rt`) | Trusted Origin + `X-XSRF-TOKEN` + Rate Limit | `200`, `401`, `403`, `429` |
| `POST` | `/api/v1/auth/logout` | Cookie and/or Bearer (idempotent) | Trusted Origin + `X-XSRF-TOKEN` | `204`, `403` |
| `POST` | `/api/v1/auth/logout-all` | Bearer JWT (live DB session verified) | Trusted Origin + `X-XSRF-TOKEN` | `204`, `401`, `403` |
| `GET` | `/api/v1/auth/me` | Bearer JWT (live DB session verified) | CORS Allowlist | `200`, `401` |
| `POST` | `/api/v1/auth/forgot-password` | Public (uniform `202` response) | Trusted Origin + IP Rate Limit + DB Cooldown | `202`, `400`, `403`, `429` |
| `POST` | `/api/v1/auth/reset-password` | Public (`#token=` fragment -> JSON body) | Trusted Origin + IP Rate Limit | `200`, `400`, `403`, `429` |
| `GET` | `/api/v1/districts` | Public reference catalog | CORS Allowlist | `200` |
| `PATCH` | `/api/v1/admin/accounts/{userId}/ngo-verification` | `ADMIN` Bearer JWT (`@equimealAuth.isAdmin`) | Bearer RBAC | `200`, `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/v1/admin/accounts/{userId}/volunteer-verification` | `ADMIN` Bearer JWT (`@equimealAuth.isAdmin`) | Bearer RBAC | `200`, `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/v1/admin/accounts/{userId}/status` | `ADMIN` Bearer JWT (`@equimealAuth.isAdmin`) | Bearer RBAC + Last-Admin Guard | `200`, `400`, `401`, `403`, `404`, `409` |

---

## 2. Endpoint Contracts

### `GET /api/v1/auth/csrf`
Sets the `XSRF-TOKEN` cookie and returns its token metadata for SPA requests:

```json
{
  "token": "<csrf-token-value>",
  "headerName": "X-XSRF-TOKEN",
  "parameterName": "_csrf"
}
```

### `POST /api/v1/auth/register`
- Enumeration-resistant `202 Accepted` for new or duplicate email submissions (`ADMIN` rejected with `403 ADMIN_REGISTRATION_FORBIDDEN`).
- Sends verification email (`{FRONTEND_BASE_URL}/verify-email#token=<redacted-token>`) strictly post-commit.

### `POST /api/v1/auth/verify-email`
Request:
```json
{
  "token": "<redacted-verification-token>"
}
```
Response (`200 OK`, never issues JWT or session cookies):
```json
{
  "status": "VERIFIED",
  "message": "Email verified successfully. Your account awaits administrator approval before operational access.",
  "accountStatus": "ACTIVE",
  "approvalStatus": "PENDING",
  "adminApprovalRequired": true,
  "timestamp": "2026-12-11T06:15:00Z"
}
```
Errors: `400 VERIFICATION_TOKEN_INVALID`, `400 VERIFICATION_TOKEN_USED`, `400 VERIFICATION_TOKEN_EXPIRED`, `403 ACCOUNT_RESTRICTED`, `429 RATE_LIMIT_EXCEEDED`.

### `POST /api/v1/auth/resend-verification`
Request:
```json
{
  "email": "donor@equimeal.lk"
}
```
Response (`202 Accepted`, uniform regardless of existence, verification status, or per-email `60s` cooldown):
```json
{
  "status": "ACCEPTED",
  "message": "If an eligible unverified account matches this email, a verification link will be sent shortly.",
  "timestamp": "2026-12-11T06:16:00Z"
}
```

### `POST /api/v1/auth/login`
Requires `X-XSRF-TOKEN` header + `XSRF-TOKEN` cookie + trusted `Origin`.
Request:
```json
{
  "email": "donor@equimeal.lk",
  "password": "<redacted-passphrase>"
}
```
Response (`200 OK`, sets `Set-Cookie: equimeal_rt=<redacted>; Path=/api/v1/auth; HttpOnly; SameSite=Lax` + `Secure` in prod; never includes refresh token or password hash in JSON):
```json
{
  "tokenType": "Bearer",
  "accessToken": "<redacted-rs256-jwt>",
  "expiresAt": "2026-12-11T06:30:00Z",
  "expiresIn": 900,
  "user": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "email": "donor@equimeal.lk",
    "fullName": "Amaya Perera",
    "firstName": "Amaya",
    "lastName": "Perera",
    "role": "DONOR",
    "status": "ACTIVE",
    "emailVerified": true,
    "approvalStatus": "VERIFIED",
    "operationallyApproved": true,
    "preferredLocale": "EN"
  }
}
```
Errors: `401 INVALID_CREDENTIALS` (unknown email or bad password), `403 EMAIL_NOT_VERIFIED`, `403 ACCOUNT_SUSPENDED`, `403 ACCOUNT_DEACTIVATED`, `403 CSRF_TOKEN_INVALID`, `403 UNTRUSTED_ORIGIN`, `429 RATE_LIMIT_EXCEEDED` (`Retry-After`).

### `POST /api/v1/auth/refresh`
Requires `equimeal_rt` HttpOnly cookie, `X-XSRF-TOKEN`, `XSRF-TOKEN` cookie, and trusted `Origin`.
- Returns `200 OK` with fresh `AuthTokenResponse` JSON and rotated `Set-Cookie: equimeal_rt=...`.
- On missing/invalid/expired/replayed/restricted tokens, clears `equimeal_rt` (`Max-Age=0`) and returns `401` (`REFRESH_TOKEN_MISSING`, `INVALID_REFRESH_TOKEN`, `REFRESH_TOKEN_EXPIRED`, `SESSION_ABSOLUTE_EXPIRED`, `REFRESH_TOKEN_REUSE_DETECTED`) or `403` (`ACCOUNT_SUSPENDED`, `ACCOUNT_DEACTIVATED`).

### `POST /api/v1/auth/logout` & `POST /api/v1/auth/logout-all`
- Requires `X-XSRF-TOKEN` + trusted `Origin`.
- `/logout` revokes the current `token_family_id`, clears `equimeal_rt`, returns `204 No Content` (safe idempotently), and immediately invalidates bearer tokens tied to that session family.
- `/logout-all` requires `Authorization: Bearer <jwt>`, revokes all active sessions for `principal.userId()` only, clears `equimeal_rt`, and returns `204 No Content`.

### `GET /api/v1/auth/me`
Requires valid non-revoked RS256 `Authorization: Bearer <jwt>` for an `ACTIVE` email-verified user; returns `200 OK` (`CurrentUserResponse`) or `401 UNAUTHORIZED`.

---

### `POST /api/v1/auth/forgot-password`
Returns uniform `202 Accepted` regardless of account existence or status. Dispatches `{FRONTEND_BASE_URL}/reset-password#token=<rawToken>` strictly `AFTER_COMMIT` for `ACTIVE` email-verified users while respecting IP limits and DB cooldown/hourly/daily quotas (`429 RATE_LIMIT_EXCEEDED`).

### `POST /api/v1/auth/reset-password`
Consumes single-use password reset token with `PESSIMISTIC_WRITE` row lock, enforces 15–128 char Unicode passphrase policy, updates Argon2id hash, revokes all active user refresh token families (invalidating existing JWTs), dispatches a password-changed security notice, and returns `200 OK`. Errors: `400 RESET_TOKEN_INVALID`, `400 RESET_TOKEN_USED`, `400 RESET_TOKEN_EXPIRED`, `400 VALIDATION_ERROR`, `403 ACCOUNT_RESTRICTED`, `429 RATE_LIMIT_EXCEEDED`.

### `GET /api/v1/districts`
Public reference endpoint returning all 25 Sri Lankan districts sorted by `nameEn` (`id`, `code`, `nameEn`, `province`) for `/register` district selection.

### Admin Governance Endpoints (`/api/v1/admin/accounts/{userId}/*`)
Strictly protected by `@PreAuthorize("@equimealAuth.isAdmin(authentication)")`:
- `PATCH /ngo-verification`: Set `VERIFIED` or `REJECTED` with audit notes/reason (`VERIFIED` activates `operationallyApproved=true` for NGOs).
- `PATCH /volunteer-verification`: Set `VERIFIED` or `REJECTED` for volunteer accounts.
- `PATCH /status`: Transition `ACTIVE`, `SUSPENDED`, or `DEACTIVATED` with mandatory reason and immediate session revocation on restriction, enforcing row-locked Last Active Admin Protection (`409 LAST_ACTIVE_ADMIN_PROTECTED`).
