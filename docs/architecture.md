# EquiMeal — System Architecture Plan

---

## 1. Architectural Style: Modular Monolith

EquiMeal adopts a **Modular Monolithic Architecture** consisting of:
1. **Frontend Application (`frontend/`):** Next.js (App Router) + React + TypeScript (strict) deployed independently on Vercel.
2. **Backend Application (`backend/`):** Single deployable Java 21 LTS + Spring Boot application organized internally by **business domain modules**, deployed on Render (or compatible Java container host).
3. **Database (`PostgreSQL`):** Single relational PostgreSQL database managed via Flyway migrations.

### Why Modular Monolith (Interview Rationale)
- **Avoids Premature Distribution:** No network hops, distributed transaction sagas, or service discovery overhead for an internship-scale/early-stage platform.
- **Preserves Clean Boundaries:** Each business domain (`auth`, `donation`, `request`, `matching`, `delivery`, etc.) lives in its own package with strict controller -> service -> repository boundaries and DTO contracts.
- **ACID Consistency:** Food reservation and partial allocation across donations and requests require strong transactional guarantees (`@Transactional` + locking), which are native in a single relational database.

```mermaid
flowchart LR
    User["Web Browser / Mobile Browser"] -->|"HTTPS + Next.js App Router"| FE["Frontend: Next.js + Tailwind + TanStack Query"]
    FE -->|"REST JSON /api/v1/* + JWT Bearer"| BE["Backend: Spring Boot Modular Monolith"]
    BE -->|"Spring Data JPA + Flyway"| DB[("PostgreSQL Database")]
    BE -->|"Maps / Geocoding"| GMAPS["Google Maps APIs"]
    BE -->|"Nutrition Lookup"| USDA["USDA FoodData Central API"]
    BE -->|"AI Chatbot Proxy"| LLM["OpenAI or Gemini API"]
    BE -->|"Image Upload / Signing"| CLOUD["Cloudinary API"]
    BE -->|"Transactional Emails"| RESEND["Resend API"]
```

---

## 2. Frontend Architecture (`frontend/`)

- **Framework:** Next.js (App Router) with React and TypeScript `strict: true`.
- **Routing & Localization:** `next-intl` locale routing (`en`, `si`, `ta`) with public route group `(public)` and protected role-based dashboard route group `(dashboard)`.
- **State & Data Fetching:**
  - **Server State:** TanStack Query for API caching, pagination, optimistic/invalidated mutations, and loading/error states.
  - **Forms & Validation:** React Hook Form + Zod schemas mirroring backend Jakarta Bean Validation constraints.
  - **Auth Session Handling:** Memory-only RS256 JWT access token + `HttpOnly; SameSite=Lax` rotating refresh cookie (`Path=/api/v1/auth`), CSRF bootstrap (`X-XSRF-TOKEN`), Fetch client (`apiRequest`) with single-flight refresh retry, `Web Locks` cross-tab refresh serialization, `BroadcastChannel` multi-tab logout sync, and clean cache/state clearing on revocation.
- **Feature-Based Organization:** `src/features/<domain>/` groups domain components, hooks, types, schemas, and API services without leaking backend shapes directly into UI components.

---

## 3. Backend Architecture (`backend/`, base package `com.equimeal`)

### 3.1 Layered Architecture Inside Each Module
Every business module follows strict layering:
- **Controllers (`controller/`):** Thin REST controllers (`/api/v1/...`), Swagger annotations, `@Valid` DTO binding, `@PreAuthorize` checks. No business logic or repository calls.
- **Services (`service/`):** Business logic, transaction boundaries (`@Transactional`), resource ownership checks, state machine guards, domain events.
- **Repositories (`repository/`):** Spring Data JPA interfaces, custom `@Query` with pagination and fetch joins.
- **Entities (`entity/`):** JPA `@Entity` classes mapped to PostgreSQL tables (never exposed directly in API responses).
- **DTOs & Mappers (`dto/`, `mapper/`):** Immutable Java `record` request/response DTOs and explicit mapper classes.

### 3.2 Cross-Cutting Packages (`com.equimeal.common.*`)
- `security/`: JWT token provider, filter chain, `UserDetailsService`, refresh token rotation, rate-limiting filter.
- `config/`: CORS policy, OpenAPI/Swagger, Jackson UTC serialization, RestClient/WebClient configuration, Async/Scheduler config.
- `exception/`: `@RestControllerAdvice` global exception handler returning standardized RFC 7807 / structured error responses without stack trace leakage.
- `validation/`: Custom Jakarta Bean Validation annotations (e.g., Sri Lankan district enum, future expiry window).
- `integration/`: Isolated clients for Google Maps, USDA FoodData Central, OpenAI/Gemini, Cloudinary, and Resend with circuit-breaker/fallback handling and interface abstraction for testability.

---

## 4. REST API & Authentication Strategy

### 4.1 API Conventions
- **Base Path:** `/api/v1/...`
- **Pagination:** Standard `?page=0&size=20&sort=createdAt,desc` returning uniform paged envelope.
- **Timestamps:** ISO-8601 UTC strings (`2026-12-08T10:30:00Z`) from backend; formatted in `Asia/Colombo` on the client.
- **Error Envelope:** Consistent structure `{ timestamp, status, error, code, message, path, fieldErrors }`.

### 4.2 Authentication & Refresh Token Rotation
1. **Login:** Validates Argon2id password hash, issues short-lived **RS256 JWT Access Token** (15 min default) + cryptographically random opaque **Refresh Token** (7 days default, 30-day absolute session cap, stored as SHA-256 hash in `refresh_tokens` table, delivered in `HttpOnly; SameSite=Lax` cookie with `Secure` in production).
2. **Rotation & Reuse Detection:** Every `/api/v1/auth/refresh` call revokes the presented refresh token and issues a new pair. If a previously revoked refresh token is replayed, the entire token family for that session/user is revoked immediately.
3. **Logout:** Revokes the active refresh token record and clears the cookie.
4. **Rate Limiting:** Bucket4j / sliding-window rate limiter on `/api/v1/auth/login`, `/register`, `/forgot-password`, and `/chatbot`.

---

## 5. External API Integration Strategy

- **Zero Secrets in Code / Repo:** All API keys reside exclusively in environment variables (`.env` locally, platform secret store in production).
- **Backend Proxy Rule:** OpenAI/Gemini, USDA FoodData Central, and Resend are called **only from the backend** so keys never reach the browser. Cloudinary uploads use backend-signed upload signatures or backend upload endpoints.
- **Development Fallbacks:** Interface-driven adapters (`EmailSender`, `AiChatProvider`, `NutritionProvider`, `MapsClient`) allow deterministic mock/stub implementations during local dev or CI when external API keys are absent, while clearly flagging fallback mode.

---

## 6. Proposed Repository Structure

```text
equimeal/
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── [locale]/
│   │   │   │   ├── (public)/
│   │   │   │   ├── (auth)/
│   │   │   │   └── (dashboard)/
│   │   │   └── layout.tsx
│   │   ├── components/
│   │   │   ├── ui/               # shadcn/ui primitives
│   │   │   ├── layout/           # Header, Sidebar, Footer, Breadcrumbs
│   │   │   └── shared/           # EmptyState, ErrorState, ConfirmDialog, DataTable
│   │   ├── features/             # Domain UI + hooks (auth, donations, requests, matching, ...)
│   │   ├── hooks/
│   │   ├── lib/                  # API client, query client, date/timezone helpers
│   │   ├── services/
│   │   ├── types/
│   │   ├── validations/          # Shared Zod schemas
│   │   └── styles/               # globals.css with mandatory design tokens
│   ├── messages/                 # en.json, si.json, ta.json
│   ├── public/
│   └── tests/
├── backend/
│   ├── src/main/java/com/equimeal/
│   │   ├── common/               # config, security, exception, validation, integration
│   │   ├── auth/
│   │   ├── user/
│   │   ├── donation/
│   │   ├── request/
│   │   ├── matching/
│   │   ├── nutrition/
│   │   ├── delivery/
│   │   ├── safety/
│   │   ├── notification/
│   │   ├── chatbot/
│   │   ├── analytics/
│   │   ├── feedback/
│   │   └── admin/
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   └── db/migration/         # Flyway V1__..., V2__...
│   ├── src/test/java/com/equimeal/
│   └── pom.xml
├── docs/
├── .github/workflows/
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```
