# EquiMeal — Feature-by-Feature Development Roadmap

> **Development Rule:** Execute one feature/step at a time. Complete implementation, unit/integration tests, and user review before advancing to the next milestone.

---

## 1. Stage-by-Stage Roadmap & Dependencies

### Stage 01 — Project Foundation
1. **Project Planning & Requirement Analysis** *(Current Phase 01)*
2. **Project Initialization & Environment Setup** *(Depends on: Java 21 LTS, Maven, PostgreSQL/Docker local readiness)*
3. **Database Design & Configuration** *(Depends on: Step 2)*
4. **Global UI Design System** *(Depends on: Step 2)*
5. **Public Landing Page & Navigation** *(Depends on: Step 4)*

### Stage 02 — Core Features
6. **User Authentication & Authorization** *(Depends on: Steps 3, 4)*
7. **User Profiles & Role-Based Dashboards** *(Depends on: Steps 5, 6)*
8. **Food Donation Management** *(Depends on: Steps 6, 7 + Cloudinary integration)*
9. **Food Request Management** *(Depends on: Steps 6, 7)*
10. **Food Safety & Quality Management** *(Depends on: Step 8 + Spring Scheduler)*
11. **Basic Admin Management** *(Depends on: Steps 6–10)*

### Stage 03 — Smart Distribution
12. **Smart Food Matching System** *(Depends on: Steps 8, 9, 10)*
13. **Google Maps API Integration** *(Depends on: Steps 8, 9, 12)*
14. **Volunteer Management** *(Depends on: Steps 6, 7, 13)*
15. **Food Distribution & Delivery Tracking** *(Depends on: Steps 12, 14)*
16. **Notification System** *(Depends on: Steps 6, 12, 15 + Resend API)*

### Stage 04 — Advanced Features
17. **Nutrition Analysis & Monitoring** *(Depends on: Step 8 + USDA FoodData Central)*
18. **Nutritional Gap Analysis** *(Depends on: Steps 9, 17)*
19. **Food Demand Heatmap** *(Depends on: Steps 9, 13)*
20. **AI-Powered Chatbot** *(Depends on: Steps 6, 17 + OpenAI/Gemini API)*
21. **Analytics & Reporting** *(Depends on: Steps 8–18)*
22. **Feedback & Rating System** *(Depends on: Step 15)*
23. **Multilingual Support (`en`, `si`, `ta`)** *(Depends on: Stage 01–04 UI text catalogs)*
24. **Advanced Admin Management** *(Depends on: Steps 10, 21, 22)*

### Stage 05 — Project Finalization
25. **UI/UX Refinement & Responsiveness (WCAG 2.2 AA audit)**
26. **Comprehensive Software Testing (JUnit/Testcontainers, Vitest/RTL, Playwright, Postman)**
27. **Security Testing & OWASP Review**
28. **Docker & Containerization (`Dockerfile`, `docker-compose.yml`)**
29. **GitHub Actions CI/CD**
30. **Cloud Deployment (Vercel + Render + Managed PostgreSQL)**
31. **Final Project & Portfolio Documentation**

---

## 2. Dependency Flow

```mermaid
flowchart TD
    S1["Stage 01: Foundation & DB & Design System"] --> S2A["Auth & Profiles"]
    S2A --> S2B["Donations & Requests & Safety"]
    S2B --> S2C["Basic Admin Verification"]
    S2B --> S3A["Smart Matching Engine"]
    S3A --> S3B["Google Maps + Volunteers + Delivery Tracking"]
    S3B --> S3C["Notifications (In-App + Resend)"]
    S2B --> S4A["Nutrition Analysis & Gap Monitoring"]
    S3B --> S4B["Feedback + Analytics + Heatmap"]
    S4A --> S4C["AI Chatbot + Multilingual + Advanced Admin"]
    S4B --> S5["Stage 05: QA, Security, Docker, CI/CD, Deployment"]
    S4C --> S5
```

---

## 3. Testing Strategy Across Stages

| Layer | Tools | Scope |
| :--- | :--- | :--- |
| **Backend Unit** | JUnit 5, Mockito | Service rules, matching score math, state machine transitions, mapper logic |
| **Backend Integration** | Spring Boot Test, Testcontainers (PostgreSQL) | Flyway migrations, repository queries, concurrency locking, RBAC security filter tests |
| **Frontend Unit/Component** | Vitest, React Testing Library | Form validation (Zod), hooks, accessible UI states, role guards |
| **End-to-End** | Playwright | Critical user journeys (Register -> Donate -> Request -> Match -> Deliver) |
| **API Contract & Manual QA** | Postman + Swagger UI | Full request/response verification and negative security cases |

---

## 4. External API Requirements, Costs & Constraints

| API | Purpose | Free Tier / Cost Considerations | Key & Fallback Strategy |
| :--- | :--- | :--- | :--- |
| **Google Maps Platform** | Maps JS, Geocoding, Directions | Requires billing account; monthly free credit tier applies | Env var key; restrict HTTP referrer / IP; no paid activation without user approval |
| **USDA FoodData Central** | Reference nutrition lookup | Free API key (`api.data.gov`) with rate limits | Backend proxy + DB caching (`nutrition_profiles`) + local Sri Lankan staples seed |
| **OpenAI or Gemini API** | Multilingual AI chatbot | Usage-based billing (or Gemini free tier with strict quota limits) | Backend proxy only; rate limit per user; mock adapter in dev/tests |
| **Cloudinary** | Food image storage & CDN | Generous free tier (storage & bandwidth limits) | Backend-signed upload params; validate MIME type & max size |
| **Resend** | Transactional emails | Free tier (daily/monthly email limits, domain verification for prod) | `EmailSender` interface with console/log fallback in local dev |

---

## 5. Technical Risks, Limitations & Mitigations

| Risk / Limitation | Impact | Mitigation |
| :--- | :--- | :--- |
| **Double allocation under concurrent match acceptance** | Over-committed food stock | `@Version` optimistic locking + pessimistic DB lock (`SELECT FOR UPDATE`) inside `@Transactional` |
| **Beneficiary PII or exact home coordinate leak** | Privacy / safety risk | Separate public DTO projections; district-centroid aggregation for maps/heatmaps |
| **Missing local dev tools (Java 21, Maven, Docker, PostgreSQL)** | Blocks Stage 01 Step 2 | Documented in `environment-checklist.md`; resolve before initialization |
| **USDA missing Sri Lankan cooked dishes** | Incomplete nutrition coverage | Clearly label estimated data; maintain verified local dish/staple mapping table |
| **External API quota exhaustion or downtime** | Degraded UX | Graceful degradation, DB caching, and non-blocking fallbacks |
| **Cross-script layout breaks (Sinhala/Tamil)** | Clipped text / broken tables | Flexible layouts, `Noto Sans Sinhala`/`Tamil`, early testing in Stage 04 |
