# EquiMeal – Smart Food Distribution and Nutrition Support Platform

**Tagline:** *Equal Access. Better Nutrition.*  
**Target Region:** Sri Lanka (All 25 Districts)  
**Architecture:** Modular Monolithic Architecture (Next.js App Router + Spring Boot + PostgreSQL)

> **Current Status:** Phase 06.10 Complete — Authentication, RBAC, Admin Governance & Premium Frontend Visual Redesign Verified

---

## 1. Project Overview

EquiMeal is a nutrition-aware, full-stack food distribution platform built to connect food donors (hotels, restaurants, supermarkets, farms, businesses, individuals) with beneficiaries, verified NGOs, and volunteers across Sri Lanka. The project is developed incrementally feature-by-feature using clean modular engineering, OWASP security practices, and automated testing.

---

## 2. Technology Stack

- **Frontend:** Next.js (App Router), React, TypeScript (strict), Tailwind CSS, shadcn/ui, Lucide React, TanStack Query, React Hook Form, Zod, Recharts, `next-intl`, ESLint, Prettier
- **Backend:** Java 21 LTS, Spring Boot 4.1.3, Maven Wrapper (`mvnw`), Spring Web MVC, Spring Data JPA, Spring Security, Jakarta Bean Validation, Flyway, Spring Boot Actuator, Springdoc OpenAPI / Swagger
- **Database:** PostgreSQL 16 (via Docker Compose) + Flyway Database Migrations

---

## 3. Prerequisites

- **Java:** Eclipse Temurin / JDK **21 LTS** (`JAVA_HOME` configured)
- **Node.js & npm:** Node.js **20+ LTS** (verified on `v24.23.0`) and npm (`11.21.3`)
- **Docker & Docker Compose:** Docker Desktop (verified on Engine `29.10.1` / Compose `v5.8.1`)
- **Git:** Git 2.x

*(A global Maven installation is not required; use `./mvnw` / `.\mvnw.cmd` in `backend/`.)*

---

## 4. Repository Structure

```text
EquiMeal/
├── backend/                  # Spring Boot modular monolith (com.equimeal)
│   ├── .mvn/wrapper/         # Maven Wrapper configuration
│   ├── src/main/java/com/equimeal/
│   │   ├── common/           # config, security, exception, entity
│   │   └── health/           # Phase 02 health check endpoint
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   ├── application-dev.yml
│   │   ├── application-prod.yml
│   │   └── db/migration/     # Flyway SQL migrations
│   ├── src/test/
│   ├── mvnw / mvnw.cmd
│   └── pom.xml
├── frontend/                 # Next.js App Router application
│   ├── messages/             # en.json, si.json, ta.json
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/ui/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   ├── styles/           # globals.css (official EquiMeal tokens)
│   │   ├── types/
│   │   └── validations/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── docs/                     # Phase 01+ architecture, requirements & progress docs
├── docker-compose.yml        # PostgreSQL 16 container
├── .env.example              # Root environment template
└── .gitignore
```

---

## 5. Environment Variable Setup

1. Copy the root template to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Copy the frontend template to `frontend/.env.local`:
   ```powershell
   Copy-Item frontend\.env.example frontend\.env.local
   ```
3. Update development passwords/URLs in `.env` and `frontend/.env.local` as needed. **Never commit `.env` or `.env.local` to Git.**

---

## 6. Startup Commands

### 6.1 Start PostgreSQL 16 (Docker Compose)
```powershell
docker compose up -d postgres
docker compose ps
```
PostgreSQL listens on `127.0.0.1:5432` with database `equimeal_db` and persistent volume `equimeal_postgres_data`.

Optional local email capture (Mailpit on `127.0.0.1:1025` SMTP and `http://localhost:8025` web UI):
```powershell
docker compose --profile dev-mail up -d
docker compose --profile dev-mail down
```

### 6.2 Start the Backend (Spring Boot)
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
Runs on **http://localhost:8080** using profile `dev` (loading root `.env`).

### 6.3 Start the Frontend (Next.js)
```powershell
cd frontend
npm.cmd run dev
```
Runs on **http://localhost:3000** (or `npm run dev` outside restricted PowerShell execution policy).

---

## 7. Health & Verification Endpoints

| **Service** | **URL** | **Notes** |
| :--- | :--- | :--- |
| **Public Landing Page** | `http://localhost:3000` | Responsive public landing page linking `Login` (`/login`), `Get Started` (`/register`), and role CTAs |
| **Auth Pages** | `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Full-stack auth UI with Argon2id/RS256 JWT, Mailpit dev capture, and `#token=` fragment scrubbing |
| **Protected Role Workspaces** | `/dashboard`, `/dashboard/{donor,beneficiary,ngo,volunteer,admin}` | Memory-token guarded workspaces with NGO/Volunteer `PendingApprovalView` gate |
| **Frontend Dev Status Page (Dev Only)** | `http://localhost:3000/dev-status` | Development-only live backend & DB connectivity check (`HTTP 404` in production) |
| **Design System Showcase (Dev Only)** | `http://localhost:3000/design-system` | Development-only UI/component showcase (`HTTP 404` in production) |
| **Backend Health & Reference** | `http://localhost:8080/api/v1/health`, `/districts` | Public health check (`UP`) and 25 Sri Lankan districts lookup |
| **Spring Boot Actuator** | `http://localhost:8080/actuator/health` | Reports application + PostgreSQL (`components.db`) health |
| **Swagger UI (Dev Only)** | `http://localhost:8080/swagger-ui.html` | Interactive OpenAPI 3 docs (disabled in `prod` profile) |

---

## 8. Troubleshooting

- **PowerShell blocks `npm` (`AuthorizationManager check failed`):** Use `npm.cmd` (e.g., `npm.cmd run dev`) or adjust your user PowerShell execution policy if permitted.
- **PostgreSQL connection refused on backend start:** Confirm `docker compose ps` shows `equimeal-postgres` as `(healthy)` and verify `.env` credentials match the container (`POSTGRES_USER` / `DB_USERNAME` and `POSTGRES_PASSWORD` / `DB_PASSWORD`). Note: changing `.env` passwords after the volume `equimeal_postgres_data` was already initialized does not alter an existing database password inside the volume.
- **Frontend shows Backend Disconnected:** Check that Spring Boot is running on port `8080`, `frontend/.env.local` has `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1`, and `CORS_ALLOWED_ORIGINS` includes `http://localhost:3000`.
- **Port already in use (`3000`, `8080`, or `5432`):** Run `Get-NetTCPConnection -LocalPort 3000,8080,5432` to identify the conflicting process before starting services.
