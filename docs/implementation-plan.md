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

### Phase 03 — Database Design & Configuration *(Recommended Next Task)*
- **Deliverables:**
  - PostgreSQL local/Docker database running.
  - Initial Flyway baseline migration (`V1__init_core_schema.sql`) creating core `users`, `refresh_tokens`, and `user_profiles` (or agreed initial schema) with indexes and constraints.
  - Backend JPA connection & Flyway startup verification test.

### Phase 04 — Global UI Design System
- **Deliverables:**
  - Exact CSS variables in `globals.css`, Tailwind theme mapping, Google Fonts (`Plus Jakarta Sans`, `Inter`, `Noto Sans Sinhala`, `Noto Sans Tamil`).
  - Shared primitives: Button, Card, Badge, Input, DataTable wrapper, Skeletons, EmptyState, ErrorState, ConfirmDialog, Toast provider.

### Phase 05 — Public Landing Page & Navigation
- **Deliverables:**
  - Responsive public layout (Header, Mobile Drawer, Footer), Home page, About Us, How It Works, Food Safety Guidelines, FAQ, Contact Us, 404/Access Denied pages.
  - Real backend health/public stats integration readiness (no fake hardcoded metrics presented as live data).

---

## 3. Recommended Git Commit Convention

Use Conventional Commits per completed feature/phase:
- `docs(planning): complete phase 01 project planning and environment analysis`
- `chore(init): initialize equimeal frontend, backend, and docker-compose`
- `feat(db): configure postgresql and initial flyway schema`
- `feat(ui): implement equimeal modern sustainable green design system`
- `feat(auth): implement jwt authentication, refresh rotation, and rbac`
