# EquiMeal — Incremental Implementation Plan

This document guides **how each feature is built, verified, and shipped** one step at a time.

---

## 1. Per-Feature Execution Loop

Every feature from Phase 02 onward follows this 6-step engineering checklist:

1. **Clarify & Confirm:** Resolve any open business rules for the feature and confirm API/DB additions.
2. **Database & Domain (Backend):** Add Flyway migration (if needed), JPA entity, repository, DTOs, mapper, service with validation & authorization, and controller.
3. **Backend Verification:** Write JUnit 5 + Mockito unit tests and Spring Boot Test / Testcontainers integration tests; run `mvn test`.
4. **Frontend Implementation:** Add Zod schemas, TypeScript types, TanStack Query hooks/services, and UI components matching `design-system.md` (with loading, empty, and error states).
5. **Frontend & E2E Verification:** Run TypeScript check (`tsc --noEmit`), Vitest/RTL tests, and relevant Playwright/UI checks.
6. **Review & Commit:** Present summary + verification results + suggested Git commit message, then wait for user approval before the next feature.

---

## 2. Immediate Next Phases (Stage 01 Breakdown)

### Phase 02 — Project Initialization & Environment Setup *(Completed & Verified)*
- **Delivered:**
  - Monorepo root files: `.gitignore`, `.env.example`, `.env` (git-ignored), `README.md`, `docker-compose.yml` (`postgres:16.8-alpine` with persistent volume & healthcheck).
  - `backend/` Spring Boot 4.1.3 skeleton (`com.equimeal`, Java 21, Maven Wrapper `mvnw.cmd`, Web MVC, Security, JPA, Validation, Flyway + PostgreSQL, Actuator, Springdoc OpenAPI, `dev`/`prod` profiles, global exception handler, restricted CORS, and `/api/v1/health`), with `.\mvnw.cmd clean test` passing 7/7 tests.
  - `frontend/` Next.js 16.5.1 (Webpack mode) + TypeScript strict + Tailwind CSS v4 (`@tailwindcss/postcss`) + shadcn/ui foundation + Lucide React + TanStack Query + React Hook Form + Zod + Recharts + `next-intl` + Prettier + ESLint + official CSS design tokens + temporary live connectivity verification page.

### Phase 03 — Database Design & Configuration *(Completed & Verified)*
- **Delivered:**
  - **Phase 03.1:** Comprehensive schema, relationship, security, Flyway, JPA, and testing plan (corrected table counts: 10 Phase 03.2 tables + 16 future tables = 26 platform tables).
  - **Phase 03.2:** Added Testcontainers (`spring-boot-testcontainers`, `testcontainers-junit-jupiter`, `testcontainers-postgresql` in test scope) to `backend/pom.xml`.
  - Preserved `V1__init_baseline.sql` unchanged (`checksum: -1172130750`); implemented `V2__create_reference_tables_and_seed.sql` (3 reference tables + 25 SL districts, 8 food categories, 9 allergens) and `V3__create_users_auth_and_profiles.sql` (7 auth/user/profile/audit tables).
  - Implemented JPA enums, entities, and repositories across `com.equimeal.common.enums`, `reference`, `user`, `auth`, and `audit` matching `BaseEntity` and `hibernate.ddl-auto: validate`.
  - Verified isolated Testcontainers integration tests, dev DB Flyway migration (`V1`–`V3`), and live health endpoints (`14/14` backend tests passing).

### Phase 04 — Global UI Design System *(Completed & Verified)*
- **Delivered:**
  - Extended `frontend/src/styles/globals.css` with all 18 approved colors, semantic alert surface/foreground tokens, `--control-border` (`>= 3:1`), elevation/radius scale, `:focus-visible`, `.skip-link`, and `prefers-reduced-motion` support.
  - Installed `radix-ui` (`1.8.4`), `sonner` (`2.0.8`), and Vitest `4.1.12` + React Testing Library `16.3.3`.
  - Implemented 25+ reusable UI, feedback, and layout primitives (`Button`, `IconButton`, `FormField`, `Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `Switch`, `Card`, `Badge`, `Avatar`, `Table`, `Pagination`, `Dialog`, `ConfirmDialog`, `DropdownMenu`, `Tooltip`, `Tabs`, `Breadcrumbs`, `Alert`, `Spinner`, `Skeleton`, `EmptyState`, `ErrorState`, `Toaster`, `PageContainer`, `SectionContainer`, `PublicHeader`, `MobileNav`, `PublicFooter`, `DashboardShell`, `DashboardSidebar`) plus 5-role preview navigation config.
  - Refactored `DevStatusView` to use semantic tokens and shared feedback components; added development-only `/design-system` showcase (returning `404` in production).
  - Verified `format:check`, `typecheck`, `lint`, `vitest run` (`11/11` passing), and `next build --webpack`.
  - **Phase 04.8 Security Hardening:** Resolved high-severity `zod` vulnerability `GHSA-mrhx-c7xc-m3w5` (`CWE-770`, CVSS `7.5`) by upgrading `zod` from `3.25.76` to `4.6.6` (`^4.6.6`) with `@hookform/resolvers@5.9.2` unchanged; updated `frontend/src/validations/common.ts` (`z.string().trim().pipe(z.email(...))`), added 4 Zod v4 / React Hook Form / bounded-collection regression tests in `frontend/tests/validations/common.test.tsx`, and verified `format:check`, `typecheck`, `lint`, `vitest run` (`15/15` passed), `next build --webpack`, `npm audit` (`0` vulnerabilities), `npm audit --omit=dev` (`0` vulnerabilities), and dev/prod/backend runtime checks.

### Phase 05 — Public Landing Page & Navigation *(05.1–05.8 Complete — Manual Screen-Reader / Zoom Acceptance & Commit Pending)*
- **Aligned Phase 05 Scope:** Unified responsive public landing page at `/` with functional section anchors (`#home`, `#about`, `#how-it-works`, `#features`, `#roles`, `#food-safety`, `#nutrition`, `#get-started`), accessible Stage 02 informational preview dialogs, updated `PublicHeader`/`MobileNav`/`PublicFooter`, and dev-only `/dev-status` migration. Standalone informational pages (`FAQ`, `Contact Us`, `Privacy`, `Terms`, `Food Safety Guidelines`, and dedicated `Access Denied`) are deferred to appropriate subsequent phases.
- **Phase 05.2 Delivered:**
  - Migrated `DevStatusView` to server-guarded `frontend/src/app/dev-status/page.tsx` (`HTTP 404` in production) and set static SEO `metadata` + `LandingPage` on `frontend/src/app/page.tsx`.
  - Extended `navigation.ts`, `PublicHeader`, and `MobileNav` (`Home` active `/#home`, `EN` active + `SI`/`TA` preview dropdown, `Login` & `Get Started` preview triggers, Escape/focus-restoration drawer behavior) and removed the outdated root diagnostic link from `PublicFooter`.
  - Implemented `StagePreviewModal` / `StagePreviewTriggerButton` and `HeroSection` paired with locally generated WebP imagery (`frontend/public/images/landing/hero-community-sharing.webp`, explicitly labeled illustrative).
- **Phase 05.3 Delivered:**
  - Created `landing-content.ts`, `AboutSection` (`#about` — purpose narrative + 3 mission pillars), and `HowItWorksSection` (`#how-it-works` — ordered 5-step planned workflow `01`–`05` reflecting volunteer approval rules and transparent pre-launch scope), enabling `/#about` and `/#how-it-works` links.
- **Phase 05.4 Delivered:**
  - Implemented `FeaturesSection` (`#features`) + interactive `FeaturesFilterTabs` (`All Features`, `Core Distribution`, `Nutrition and Intelligent Support`, covering all 10 planned modules including future AI assistance) and `UserRolesSection` (`#roles`) with 4 public roles (`DONOR`, `BENEFICIARY`, `NGO`, `VOLUNTEER`; `ADMIN` excluded), verified onboarding/privacy policies, 4 locally generated Sri Lankan editorial WebP assets (`role-*.webp`), and contextual role CTA preview dialogs.
- **Phase 05.5 Delivered:**
  - Implemented `FoodSafetySection` (`#food-safety` — 5 awareness principles, `Ambient`/`Refrigerated`/`Frozen` storage tags, explicit allergen unknown rule, non-guarantee disclaimer, and `food-safety-storage.webp`) and `NutritionSection` (`#nutrition` — 4 Sri Lankan nutrition awareness pillars, 6 planned Stage 04 nutrition capabilities, non-clinical disclaimer, and `nutrition-balanced-meals.webp`).
- **Phase 05.6 Delivered:**
  - Implemented `CTASection` (`#get-started` — forest-green framed CTA showcase reusing `Get Started` preview dialog, `/#how-it-works` link, and 3 mission indicators), added `#role-*` card anchors, and redesigned `PublicFooter` across Brand Area, Quick Links, Community (`/#role-*`), Resources (`/#food-safety`, `/#nutrition`, `/#get-started`), upcoming non-interactive notes, and current-year pre-launch attribution.
- **Phase 05.7 & 05.8 Delivered:**
  - Hardened accessibility (`MobileNav` Tab/Shift+Tab trap + body scroll lock, `PublicHeader` brand `aria-label`), SEO pre-launch `robots` (`index: false, follow: false` until live deployment domain + `NEXT_PUBLIC_SITE_URL` are configured for production indexing & `summary_large_image` social previews).
  - Completed full-stack Phase 05.8 QA: `format:check`, `typecheck`, `lint`, `vitest run` (`29/29`), `next build --webpack`, `npm audit` & `npm audit --omit=dev` (`0` vulnerabilities), `.\mvnw.cmd test` (`14/14`), PostgreSQL Flyway `V1`–`V3` checksums + reference seed counts, live dev/prod runtime & isolated Chrome CDP checks across 11 viewports (`0px` overflow, `7/7` WebP assets loaded, `0` console/hydration/network errors). Committed in `02db654` (`feat(landing): implement complete responsive public landing page`). Remaining manual checks: Windows Narrator/NVDA screen-reader walkthrough and `200%` manual browser zoom confirmation.

### Phase 06.1 & 06.2 — Authentication Architecture & Backend Authentication Foundation *(Completed & Verified; Phase 06.3 Tokens/Email & Phase 06.4 Frontend Pending)*
- **Delivered:**
  - Reviewed and documented full authentication architecture (`docs/authentication-architecture.md`) and REST API contract (`docs/authentication-api.md`) aligned with OWASP ASVS / NIST SP 800-63B.
  - Preserved `V1`–`V3` intact and added non-destructive `V4__create_volunteer_profiles.sql`, `VolunteerProfile`, and `VolunteerProfileRepository` to support mandatory volunteer approval tracking at registration.
  - Added Bouncy Castle `org.bouncycastle:bcprov-jdk18on:1.87` to `backend/pom.xml` for `Argon2PasswordEncoder` (`19 MiB`, `2` iterations, `1` parallelism, `16`-byte salt, `32`-byte hash) and suppressed Spring Boot's default generated in-memory security password (`disabledDefaultUserDetailsService`).
  - Implemented `POST /api/v1/auth/register` (`DONOR`, `BENEFICIARY`, `NGO`, `VOLUNTEER`; `ADMIN` rejected with `403 ADMIN_REGISTRATION_FORBIDDEN`) with case-insensitive email normalization, un-trimmed 15–128 char Unicode passphrase validation, transactional role-profile & SHA-256 verification token persistence, uniform `202 Accepted` enumeration-resistant duplicate handling, concurrency race protection, bounded IP/email registration rate limiting (`429`), and security audit logging (`AuditService`).
  - Implemented internal `LoginFoundationService` and `AccountLifecyclePolicy` verifying password hashes before status checks (with CSPRNG-seeded dummy Argon2 verification for unknown emails) and enforcing `PENDING_VERIFICATION` / `SUSPENDED` / `DEACTIVATED` and `NGO` / `VOLUNTEER` approval policies, while keeping `/api/v1/auth/login` unexposed until Phase 06.3 JWT issuance.
  - Verified `.\mvnw.cmd test` (`27/27` passing across unit & Testcontainers PostgreSQL tests), live Flyway `V1`–`V4` checksums (`25` districts, `8` categories, `9` allergens, `0` users), live HTTP health & security probes, and full frontend regression suite (`29/29` + production build).

### Phase 06.3 & 06.4 — JWT Authentication, Secure Session Management & Email Verification *(Completed & Verified; Password Reset & Frontend Auth Pending)*
- **Delivered:**
  - Added `spring-boot-starter-security-oauth2-resource-server` (`4.1.3` / `nimbus-jose-jwt:10.9.1`) and `spring-boot-starter-mail` (`4.1.3`) to `backend/pom.xml` (additive schema reuse — no new Flyway migration required beyond `V1`–`V4`).
  - Implemented `JwtKeyManager` (RSA-2048+ PKCS#8/X.509 PEM loading, `kid` key rotation via `additionalPublicKeys`, ephemeral dev/test keys disallowed cleanly in `prod`), `JwtTokenService` (strict RS256 signature, issuer, audience, expiry, skew, and required-claim validation), and `SessionAwareJwtAuthenticationConverter` (immediate `401` revocation when sessions are logged out, replayed, suspended, deactivated, or role-changed).
  - Implemented public `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh` (`PESSIMISTIC_WRITE` atomic rotation, 30-day absolute session ceiling, `REQUIRES_NEW` token-family replay revocation executed safely after releasing row locks), `POST /api/v1/auth/logout`, `POST /api/v1/auth/logout-all`, `GET /api/v1/auth/me`, and `GET /api/v1/auth/csrf`.
  - Enforced host-only `HttpOnly` refresh cookies (`Path=/api/v1/auth`), `CookieCsrfTokenRepository` + `X-XSRF-TOKEN` on cookie auth endpoints, `TrustedOriginFilter` ahead of `CorsFilter`, `Argon2ConcurrencyGuard` semaphore bulkhead, expanded bounded `AuthRateLimiter`, and `Cache-Control: no-store`.
  - Implemented provider-independent `EmailSender` (`ResendEmailSender` for `prod`, `SmtpEmailSender` + optional `dev-mail` Mailpit profile in `docker-compose.yml` for local dev, `DevelopmentNoopEmailSender` for local fallback, `management.health.mail.enabled=false`), `VerificationEmailTemplateRenderer` (HTML-escaped EquiMeal branding + `/verify-email#token=` fragment links), `@TransactionalEventListener(AFTER_COMMIT)` dispatch, atomic `POST /api/v1/auth/verify-email` lifecycle transitions, `POST /api/v1/auth/resend-verification` (`60s` cooldown + hourly/daily DB caps + anti-enumeration), and `TokenCleanupScheduler`.
  - Verified `.\mvnw.cmd test` (`35/35` passed across unit + Testcontainers integration suites), PostgreSQL `V1`–`V4` integrity (`25/8/9` seeds, `0` test users), live runtime probes (`/api/v1/health`, `/actuator/health`, `/csrf`, `401` unauth, `403` missing CSRF & evil origin, `200` allowed CORS), and full frontend regression suite (`29/29` + production build).

### Phase 06.5 – 06.9 — Password Reset, RBAC, Admin Governance, Frontend Auth UI & Full E2E *(Completed & Verified)*
- **Delivered:**
  - **Backend Password Reset & Reference Districts (`06.5`):** Added `GET /api/v1/districts` (`DistrictController`, 25 SL districts sorted by `nameEn`), `POST /api/v1/auth/forgot-password` (uniform `202`, 30m token TTL, `AFTER_COMMIT` email dispatch, 60s/hourly/daily DB caps + IP rate limiting), and `POST /api/v1/auth/reset-password` (`PESSIMISTIC_WRITE`, Argon2id hash update, full refresh-token family revocation, security notice email, post-tx audit).
  - **Backend RBAC & Governance (`06.5`):** Added `EquiMealAuthorizationService` (`@equimealAuth`) `@PreAuthorize` enforcement, CLI-only `AdminProvisioningRunner` (`equimeal.admin.provision.enabled=true`), and `AdminAccountController` / `AdminAccountGovernanceService` (NGO/Volunteer verification + account status lifecycle + Last Active Admin Protection).
  - **Frontend Session Integration & Auth UI (`06.6`–`06.8`):** Built memory-only `auth-storage.ts`, CSRF bootstrap (`csrf.ts`), coordinated single-flight refresh & multi-tab `Web Locks`/`BroadcastChannel` sync (`auth-sync.ts`, `api-client.ts`, `auth.service.ts`, `AuthProvider`); created accessible `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` pages (`#token=` fragment scrubbing, explicit verify click, 25-district live loading); built `ProtectedRoute`, `PendingApprovalView`, `/dashboard`, and `/dashboard/{donor,beneficiary,ngo,volunteer,admin}` entry views; replaced landing placeholder modals on `PublicHeader`, `MobileNav`, `CTASection`, and `UserRolesSection` with live auth routing/session controls while preserving feature-preview dialogs on `HeroSection`.
  - **Verification (`06.9`):** Backend `.\mvnw.cmd test` (`37/37`), frontend `format:check`, `typecheck`, `lint`, `vitest run` (`49/49`), `next build --webpack` (`14/14`), `npm audit` & `npm audit --omit=dev` (`0` vulnerabilities), isolated headless Chrome CDP 7-step E2E + 10-viewport responsive sweep (`320px`–`1920px`, `0px` overflow, `0` console/page errors), and persistent `equimeal_db` Flyway `V1`–`V4` integrity (`25/8/9`, `0` users) all passed.

### Phase 06.10 — Premium Frontend Visual Redesign & UI/UX Refinement *(Completed & Verified)*
- **Delivered:**
  - Refined `globals.css` with deep forest (`--brand-deep-forest: #0B3020`, `--brand-dark-forest: #0F3D26`), golden-amber accent tokens (`--amber-*`), curated brand/sustainability gradients (`--gradient-forest`, `--gradient-golden-amber`, `--gradient-natural-cream`, `--gradient-sustainability`, `--gradient-hero-overlay`), `.bg-dot-organic`, `--shadow-elevated`, and `prefers-reduced-motion`-safe motion utilities; added `Button` `brandGradient` variant, `Badge` `amberSoft` variant, and `ScrollReveal`.
  - Generated four Sri Lankan editorial WebP scenes (`hero-fresh-harvest.webp`, `hero-community-collaboration.webp`, `about-sustainable-farming.webp`, `about-harvest-basket.webp`) and implemented full-bleed `HeroCarousel` (`HERO_AUTOPLAY_INTERVAL_MS = 5000`, manual countdown restart, pause/play, hover/focus/`visibilitychange` pause, keyboard arrows, swipe/wheel support, lazy slide hydration) beneath the seamless overlay-to-solid `PublicHeader` and emerald-accented `MobileNav`.
  - Redesigned `AboutSection` (warm golden-cream canvas, asymmetric farming + harvest basket photography, contrasting deep-forest mission block, and connected 3-pillar cards preserving verbatim copy), `HowItWorksSection` (connected 5-step timeline), `FeaturesSection` / `FeaturesFilterTabs` (`lg:grid-cols-6` Bento grid + Stage 04 amber accents), `UserRolesSection`, `FoodSafetySection`, `NutritionSection`, `CTASection`, `PublicFooter`, sticky multi-layer `AuthLayout` (`login`/`register`/`recovery`), `RegisterForm` (4 icon-enriched role cards + unified `brandGradient` CTA matching `Sign In`), `LoginForm`, `PasswordRequirements`, and recovery forms without changing backend APIs, validation rules, or auth security controls.
  - **Verification (`06.10`):** Expanded `hero-carousel.test.tsx` and `auth-pages.test.tsx`; verified `format:check`, `typecheck`, `lint`, `vitest run` (`9` files, `54/54` passed), `next build --webpack` (`14/14` routes), `npm audit` & `npm audit --omit=dev` (`0` vulnerabilities), and live headless Chromium verification including 5s autoplay, button style parity, 13 visual screenshots, and 9-viewport checks (`320px`–`1920px`, `0px` overflow, `0` console/page errors, HTTP `404` prod dev-guards).

---

## 3. Recommended Git Commit Convention

Use Conventional Commits per completed feature/phase:
- `docs(planning): complete phase 01 project planning and environment analysis`
- `chore(init): initialize equimeal frontend, backend, and docker-compose`
- `feat(db): configure postgresql and initial flyway schema`
- `feat(ui): implement equimeal modern sustainable green design system`
- `feat(auth): implement jwt authentication, refresh rotation, and rbac`
