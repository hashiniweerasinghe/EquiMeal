# EquiMeal — Software Requirements Specification

---

## 1. Project Scope Overview

EquiMeal covers **15 functional feature modules** delivered across **5 stages**. To manage complexity and ensure every feature is production-grade and thoroughly tested, the scope is divided into **MVP Scope (Stages 01–03)** and **Advanced Scope (Stage 04)**, followed by **Project Finalization (Stage 05)**.

### 1.1 MVP Scope (Core Platform & Smart Distribution)
- Foundation, Database, Design System, Public Landing Pages
- Feature 01: User Authentication & Authorization (JWT + Refresh Token Rotation + RBAC)
- Feature 02: Food Donation Management (CRUD, categories, images, expiry, allergens, partial allocation)
- Feature 03: Food Request Management (CRUD, urgency, beneficiaries count, dietary needs, fulfillment tracking)
- Feature 09 (Core): Food Safety & Quality Management (checklists, expiry validation, auto-expiry removal, unsafe reporting)
- Feature 13 (Basic): Admin Management (user/NGO/donor verification, basic moderation)
- Feature 04: Smart Food Matching System (configurable rule-based scoring, reservations, anti-duplicate allocation)
- Feature 06 (Core): Interactive Food Distribution Map (Google Maps, 25 Sri Lankan districts, privacy masking)
- Feature 07: Volunteer Management (profiles, availability, service areas, task acceptance/rejection)
- Feature 08: Food Distribution & Delivery Tracking (status-based timeline, pickup/receiver confirmation)
- Feature 10: Notification System (in-app + email alerts via Resend)

### 1.2 Advanced Feature Scope
- Feature 05: Nutrition Analysis & Monitoring + Nutritional Gap Analysis (USDA FoodData Central + Sri Lankan food data)
- Feature 06 (Advanced): Food Demand Heatmap across districts
- Feature 11: AI-Powered Chatbot (English, Sinhala, Tamil assistance; server-side API key protection)
- Feature 12: Analytics & Reporting (charts, district/date filters, PDF & CSV exports)
- Feature 14: Feedback & Rating System (ratings, reviews, complaints, moderation)
- Feature 15: Multilingual Support (`next-intl` for English, Sinhala, Tamil)
- Feature 13 (Advanced): Audit logs, complaint/incident workflows, platform settings

---

## 2. Functional Requirements

| ID | Feature Module | Key Functional Requirements |
| :--- | :--- | :--- |
| **FR-01** | Authentication & Authorization | Register (Donor, Beneficiary, NGO, Volunteer), login, email verification, forgot/reset password, JWT access tokens, rotating refresh tokens, logout/revocation, RBAC enforcement, user profile management. Admin accounts excluded from public signup. |
| **FR-02** | Food Donation Management | Create/edit/cancel donations; upload food images (Cloudinary); specify food category, quantity + unit, preparation time, expiry time, storage requirements (ambient/refrigerated/frozen), allergens, pickup window, and pickup location; search/filter/sort; donation history; status lifecycle; partial allocation support. |
| **FR-03** | Food Request Management | Create/edit/cancel requests; required food categories and quantities; beneficiary count; dietary/allergen restrictions; urgency level (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`); required-by date; status tracking (`OPEN`, `PARTIALLY_FULFILLED`, `FULFILLED`, `EXPIRED`, `CANCELLED`). |
| **FR-04** | Smart Food Matching | Configurable rule-based matching engine scoring candidate donation–request pairs by district/distance, quantity fit, category match, nutritional alignment, urgency, expiry proximity, and allergen/dietary safety. Provides explainable score breakdown, match accept/reject, atomic reservation to prevent duplicate allocation. |
| **FR-05** | Nutrition Analysis | Compute/estimate calories, protein, carbs, fat, fiber, and key micronutrients per serving and per 100g via USDA FoodData Central + Sri Lankan reference entries; label estimates clearly; provide category recommendations and community/request nutritional gap indicators without medical diagnosis. |
| **FR-06** | Interactive Distribution Map | Google Maps integration showing donation pins, NGO hubs, collection centers, distance calculations, directions links, district filters across all 25 Sri Lankan districts, and demand heatmaps. Exact beneficiary coordinates/PII must never be exposed publicly. |
| **FR-07** | Volunteer Management | Volunteer onboarding, availability toggle/schedule, preferred districts/service areas, browse eligible delivery tasks, accept/reject tasks, track active assignments and completed contribution history. |
| **FR-08** | Distribution & Delivery Tracking | Assign volunteer to matched allocation; schedule pickup; confirm pickup; update status (`ASSIGNED` -> `PICKUP_SCHEDULED` -> `PICKED_UP` -> `IN_TRANSIT` -> `DELIVERED` -> `CONFIRMED`); receiver confirmation; failed delivery & cancellation handling; audit timeline. |
| **FR-09** | Food Safety & Quality | Mandatory donor safety checklist on donation creation; server-side expiry validation; storage guidance; allergen tags; scheduled job to auto-expire/hide past-expiry donations; unsafe food reporting & recall workflow; admin incident review. Expired/unsafe donations must never be matched or shown as available. |
| **FR-10** | Notification System | Persist in-app notifications + send transactional emails (Resend) for verification, password reset, match alerts, urgent requests, volunteer assignments, pickup/expiry reminders, and delivery updates; user notification preferences. |
| **FR-11** | AI-Powered Chatbot | Conversational assistant answering platform FAQs, guiding donations/requests/volunteering, and providing general nutrition/storage guidance in English, Sinhala, and Tamil. Proxied via backend to protect API keys and enforce authorization (no private user data leakage). |
| **FR-12** | Analytics & Reporting | Real-time/aggregated KPIs from PostgreSQL: total donations, food distributed (kg/servings), beneficiaries supported, waste reduction estimate, fulfillment rate, district demand, nutrition coverage, volunteer metrics; date/district filters; Recharts visuals; CSV & PDF export. |
| **FR-13** | Admin Management | Verify NGOs and Donors; manage users (suspend/activate); moderate donations, requests, and feedback; monitor deliveries; resolve safety incidents and complaints; view audit logs; configure platform thresholds. |
| **FR-14** | Feedback & Rating | Submit ratings and written feedback on donation and delivery experiences; file complaints or unsafe food reports; display verified donor badges; admin moderation queue. |
| **FR-15** | Multilingual Support | Full UI localization in English (`en`), Sinhala (`si`), and Tamil (`ta`) via `next-intl` message catalogs; persistent language preference; localized validation messages and key notifications. |

---

## 3. Non-Functional Requirements

| Category | Requirement |
| :--- | :--- |
| **Security** | OWASP Top 10 alignment; BCrypt/Argon2 password hashing; short-lived JWT + rotating refresh tokens; strict backend RBAC + ownership checks; auth rate limiting; Jakarta Validation + Zod; parameterized JPA queries; secure Cloudinary uploads (type/size checks); CORS allowlist; HTTPS in production; audit logging; Sri Lanka PDPA-conscious PII & beneficiary location masking. |
| **Performance** | Indexed PostgreSQL foreign keys and search/filter columns; server-side pagination on all list endpoints; N+1 query prevention (`JOIN FETCH` / entity graphs); response caching where safe (e.g., nutrition reference lookups). |
| **Accessibility** | WCAG 2.2 AA target: semantic HTML, keyboard navigation, visible focus rings, ARIA labels, color contrast verification (`#172B23` on `#F8FAF7`, dark text on `#86EFAC` / `#F59E0B`), and Sinhala/Tamil font support. |
| **Reliability & Integrity** | ACID transactions around food reservation/allocation (`@Transactional` + optimistic locking `@Version` or `SELECT FOR UPDATE`) to strictly prevent double-allocation; Flyway versioned migrations; automated expiry scheduler. |
| **Time & Localization** | Store all timestamps in PostgreSQL as `TIMESTAMPTZ` (UTC); render dates/times in `Asia/Colombo` (`UTC+05:30`) on the frontend and exports. |
| **Maintainability & Testability** | Layered modular monolith (`com.equimeal.<module>`); SOLID & DRY; DTOs separated from JPA entities; automated unit, integration (Testcontainers), component (Vitest/RTL), and E2E (Playwright) tests; OpenAPI/Swagger documentation. |

---

## 4. Main Business Workflows

### 4.1 Donation to Delivery Lifecycle
```mermaid
flowchart TD
    D1["Donor creates donation + safety checklist"] --> D2{"Valid & not expired?"}
    D2 -- No --> D3["Rejected with validation errors"]
    D2 -- Yes --> D4["Status: AVAILABLE"]
    D4 --> M1["Smart Matching scores against OPEN Requests"]
    M1 --> M2["Match proposed / Receiver or NGO accepts"]
    M2 --> M3["Atomic Reservation: quantity allocated"]
    M3 --> V1["Volunteer accepts delivery task"]
    V1 --> V2["Status: PICKED_UP -> IN_TRANSIT"]
    V2 --> V3["Beneficiary or NGO confirms receipt"]
    V3 --> V4["Status: DELIVERED / FULFILLED"]
    D4 --> S1["Scheduler checks expiry or Unsafe Report"]
    S1 -- Expired or Unsafe --> S2["Removed from matching & marked EXPIRED or RECALLED"]
```

### 4.2 Smart Food Matching Flow
```mermaid
sequenceDiagram
    participant Donor
    participant Backend
    participant MatchingEngine
    participant Receiver as Beneficiary/NGO
    Donor->>Backend: Publish Donation (category, qty, expiry, district, allergens)
    Backend->>MatchingEngine: Trigger candidate scoring
    MatchingEngine->>MatchingEngine: Filter out expired, unsafe, allergen-conflicting, zero-stock
    MatchingEngine->>MatchingEngine: Compute weighted rule score + explanation breakdown
    MatchingEngine-->>Receiver: Ranked Match Recommendations + Notifications
    Receiver->>Backend: Accept Match (requested quantity)
    Backend->>Backend: Lock Donation row (@Version / TX) & reserve quantity
    Backend-->>Donor: Match confirmed; awaiting volunteer/pickup
```

---

## 5. Acceptance Criteria (Stage-Level Summary)

1. **Foundation Complete:** Empty workspace initialized into clean monorepo, PostgreSQL + Flyway connected, design tokens + typography configured, responsive public home/nav functional with zero build errors.
2. **Core Operations Complete:** Users register/login securely per role; donors publish safety-checked donations; beneficiaries/NGOs submit requests; admins verify NGOs/donors; automated tests pass for auth, validation, and ownership rules.
3. **Smart Distribution Complete:** Rule-based matcher ranks and explains matches; concurrent match acceptance cannot double-allocate stock; Google Maps shows district pins without leaking beneficiary home coordinates; volunteers accept and complete status-tracked deliveries; notifications fire reliably.
4. **Advanced Platform Complete:** Nutrition estimates and gaps render accurately; demand heatmap works across 25 districts; chatbot proxies securely; analytics match real DB queries; En/Si/Ta switching persists; feedback moderation works.
5. **Production Ready:** Full test suites green, security checks reviewed, Docker/CI pipelines passing, cloud deployment documented and verified.

---

## 6. Unresolved Business Requirements (To Clarify Before Relevant Phases)

These items must be confirmed with the project owner prior to implementing the corresponding feature rather than assuming silently:

1. **Beneficiary Verification Policy (Feature 01/13):** Can any self-registered beneficiary immediately request food, or do individual beneficiaries require NGO/Admin approval or household verification?
2. **NGO vs. Beneficiary Direct Matching (Feature 04):** Can food donors match directly with individual beneficiaries, or must certain donation sizes/categories (e.g., hotel bulk surplus) route exclusively through verified NGOs?
3. **Minimum Expiry Buffer (Feature 02/09):** What minimum remaining shelf-life before expiry (e.g., 2 hours for cooked meals, 24 hours for packaged goods) should block new donations or new matches?
4. **Partial Allocation Granularity (Feature 02/04):** *[Units Approved in Phase 03.2]* Standardized units are `KG`, `SERVINGS`, `PACKS`, and `LITERS`; future matching requires compatible units without implicit cross-unit conversion. Splitting granularity across requests remains to be confirmed before Feature 04.
5. **Volunteer Onboarding Requirements (Feature 07/13):** *[Approved in Phase 03.2]* Volunteers must complete email verification plus **mandatory administrator approval** before accepting delivery assignments or accessing sensitive beneficiary information.
6. **Sri Lankan Nutrition Dataset Source (Feature 05):** Should we seed a curated local Sri Lankan dish/ingredient table (e.g., rice & curry staples, dhal, hoppers) mapped to USDA FoodData Central / published local food composition tables?
7. **District-Level Privacy Radius (Feature 06):** For beneficiary privacy on public/volunteer maps, should public maps only show Divisional Secretariat / District centroids while exposing exact drop-off pins strictly to the assigned volunteer?
