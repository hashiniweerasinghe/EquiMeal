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
  - Completed full-stack Phase 05.8 QA: `format:check`, `typecheck`, `lint`, `vitest run` (`29/29`), `next build --webpack`, `npm audit` & `npm audit --omit=dev` (`0` vulnerabilities), `.\mvnw.cmd test` (`14/14`), PostgreSQL Flyway `V1`–`V3` checksums + reference seed counts, live dev/prod runtime & isolated Chrome CDP checks across 11 viewports (`0px` overflow, `7/7` WebP assets loaded, `0` console/hydration/network errors). Proposed commit message: `feat(landing): implement complete responsive public landing page` (uncommitted pending user approval). Remaining manual checks: Windows Narrator/NVDA screen-reader walkthrough and `200%` manual browser zoom confirmation.

---

## 3. Recommended Git Commit Convention

Use Conventional Commits per completed feature/phase:
- `docs(planning): complete phase 01 project planning and environment analysis`
- `chore(init): initialize equimeal frontend, backend, and docker-compose`
- `feat(db): configure postgresql and initial flyway schema`
- `feat(ui): implement equimeal modern sustainable green design system`
- `feat(auth): implement jwt authentication, refresh rotation, and rbac`
