# EquiMeal — Project Overview

**Full Title:** EquiMeal – Smart Food Distribution and Nutrition Support Platform  
**Tagline:** Equal Access. Better Nutrition.  
**Target Region:** Sri Lanka (All 25 Districts)  
**Architecture Style:** Modular Monolithic Architecture (Separate Next.js Frontend + Spring Boot Backend)  
**Development Approach:** Incremental, Feature-by-Feature Development  

---

## 1. Problem Statement

Sri Lanka faces persistent challenges around uneven food distribution, avoidable food waste, household food insecurity, and nutritional gaps. Hotels, restaurants, supermarkets, farms, businesses, and individuals frequently generate edible surplus food, while vulnerable individuals, families, and community groups lack reliable access to sufficient and nutritionally balanced meals.

Without a centralized, trustworthy digital coordination platform, food donors, beneficiaries, NGOs, and volunteers struggle to coordinate surplus discovery, food safety verification, nutritional matching, and last-mile collection and delivery in real time.

---

## 2. Proposed Solution

EquiMeal is a secure, responsive, nutrition-aware full-stack web platform designed to connect **Food Donors**, **Beneficiaries**, **NGOs / Organizations**, **Volunteers**, and **System Administrators**.

The platform coordinates:
- **Surplus Food Donations** with preparation, storage, allergen, and expiry tracking.
- **Prioritized Food Requests** capturing household/community size, urgency, and dietary needs.
- **Rule-Based Smart Food Matching** factoring in location, quantity, category, nutrition, allergens, urgency, and expiry.
- **Nutrition Analysis & Gap Monitoring** using verified reference data (clearly labeling estimates).
- **Location-Aware Distribution** across all 25 Sri Lankan districts with privacy protection for beneficiary addresses.
- **Volunteer-Assisted Pickup & Status-Based Delivery Tracking** from donor pickup to verified receipt.
- **Food Safety & Accountability** via safety checklists, automated expiry removal, unsafe food reporting, and admin moderation.
- **Actionable Social Impact Analytics & Multilingual Support** in English, Sinhala, and Tamil.

---

## 3. Project Objectives

1. **Reduce avoidable food waste** by connecting surplus food sources to nearby demand before expiry.
2. **Improve equitable food distribution** across all 25 districts of Sri Lanka.
3. **Improve access to nutritious food** rather than calories alone.
4. **Connect food donors, beneficiaries, NGOs, and volunteers** on a single coordinated platform.
5. **Identify potential nutritional gaps** at request and community levels.
6. **Prioritize urgent food requests** transparently using configurable rules.
7. **Improve collection and delivery efficiency** through volunteer coordination and route guidance.
8. **Promote food safety and accountability** with checklists, expiry enforcement, and audit trails.
9. **Provide measurable social impact** computed strictly from real database records.
10. **Support sustainable community development** in Sri Lanka with accessible English, Sinhala, and Tamil interfaces.

---

## 4. Target Users (5 Core Roles)

| Role | Description | Registration Path |
| :--- | :--- | :--- |
| **Food Donor** | Hotels, restaurants, supermarkets, farmers, businesses, and individuals donating surplus food. | Public registration + verification workflow |
| **Beneficiary** | Individuals, families, and communities requesting food assistance. | Public registration (privacy-protected) |
| **NGO / Organization** | Verified charities and community organizations coordinating collection and distribution. | Public registration + Admin verification required |
| **Volunteer** | Community members assisting with pickup, transport, and delivery. | Public registration + service area setup |
| **System Administrator** | Authorized platform operators managing verification, moderation, safety incidents, and configuration. | Internal/seeded provisioning only (no public registration) |

---

## 5. Mandatory Technology Stack

> **Constraint:** No MERN stack. Every stack choice below is fixed unless explicitly changed with user approval.

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js (App Router), React, TypeScript (strict mode), Tailwind CSS, shadcn/ui, Lucide React, TanStack Query, React Hook Form, Zod, Recharts, `next-intl` |
| **Backend** | Java 21 LTS, Spring Boot, Maven, Spring Web, Spring Security, Spring Data JPA, Hibernate, Jakarta Bean Validation, JWT + Refresh Token Rotation, Spring Scheduler, Springdoc OpenAPI / Swagger |
| **Database** | PostgreSQL, Flyway Database Migrations, Relational Schema |
| **Testing** | JUnit 5, Mockito, Spring Boot Test, Testcontainers, Vitest, React Testing Library, Playwright, Postman |
| **DevOps & Hosting** | Git, GitHub, Docker, Docker Compose, GitHub Actions; Planned Hosting: Vercel (Frontend), Render/Java host (Backend), Managed PostgreSQL (Database) |

---

## 6. Architectural & Engineering Principles

- **Modular Monolith:** Single deployable Spring Boot backend organized by business domain (`auth`, `donation`, `request`, `matching`, `nutrition`, `delivery`, `safety`, `notification`, `analytics`, `admin`, `chatbot`, `feedback`) plus a modular Next.js App Router frontend. Avoids microservice complexity while preserving clean module boundaries.
- **Feature-by-Feature Delivery:** Each feature is designed, implemented (backend + frontend), tested, verified, and committed cleanly before starting the next.
- **Security by Design (OWASP):** RBAC + resource ownership checks on the backend, short-lived JWTs + rotating refresh tokens, server-side validation, audit logging, and strict protection of beneficiary PII and exact coordinates.
- **Data Integrity & Timezones:** Relational integrity with PostgreSQL and Flyway; all timestamps persisted in UTC and rendered in `Asia/Colombo` (`UTC+05:30`).
- **Truthfulness in Features:** Rule-based matching is labeled as rule-based (not ML); status-based delivery tracking is labeled as status-based (not live GPS); nutrition values clearly indicate estimated/reference sources; analytics derive solely from real persisted records (demo/seed data clearly labeled).
