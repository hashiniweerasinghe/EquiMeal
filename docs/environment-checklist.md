# EquiMeal — Development Environment Inspection & Readiness Checklist

- **Last Verified:** 2026-12-08 (Phase 02 Initialization)
- **Workspace Path:** `<project-root>`
- **Operating System:** Windows 11 (64-bit)

---

## 1. Verified Tools Status

| Tool / Requirement | Target Stack | Status | Verified Path / Version |
| :--- | :--- | :--- | :--- |
| **Java JDK / Compiler** | Java 21 LTS | **Ready** | Eclipse Temurin `21.0.13.1+2-LTS` (`<JAVA_HOME>`) |
| **Maven Wrapper** | Maven 3.x (`mvnw`) | **Ready** | `backend/mvnw` & `backend/mvnw.cmd` (Apache Maven `3.10.2`, hardened for paths containing apostrophes) |
| **Node.js** | Node.js LTS | **Ready** | `v24.23.0` |
| **npm** | npm | **Ready** | `11.21.3` (`npm.cmd` verified in PowerShell) |
| **Git** | Git 2.x | **Ready** | `git version 2.54.0.windows.1` (`git init` initialized) |
| **Docker & Compose** | Docker Desktop + Compose | **Ready** | Docker Engine `29.10.1`, Docker Compose `v5.8.1`, Docker Desktop `4.102.0` |
| **PostgreSQL 16** | PostgreSQL 16 (Docker) | **Ready** | `postgres:16.8-alpine` running on `127.0.0.1:5432` (`equimeal-postgres`, healthy) |

---

## 2. Pre-Phase 02 Checklist (Completed)

- [x] `JAVA_HOME` points to Java 21 LTS (`21.0.13.1`)
- [x] Maven Wrapper (`mvnw.cmd`) executes and passes Spring Boot compilation & tests
- [x] `node -v` and `npm.cmd -v` verified (`v24.23.0` / `11.21.3`)
- [x] `git --version` verified and workspace repository initialized (`git init`, `.gitignore` protecting `.env*`)
- [x] Docker Desktop running and PostgreSQL 16 container healthy (`docker compose ps`)
- [x] Ports `3000`, `8080`, and `5432` verified free prior to service startup
