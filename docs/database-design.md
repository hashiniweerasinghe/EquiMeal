# EquiMeal — Initial Database Design Plan

> **Note:** No database or Flyway migrations are created in Phase 01. This document defines the relational schema blueprint for Stage 01 (Database Design and Configuration).

---

## 1. Core Design Standards

- **Engine:** PostgreSQL (15/16+ recommended) managed exclusively through **Flyway** SQL migrations (`V1__...`, `V2__...`).
- **Primary Keys:** `UUID` (generated cleanly at application or DB level via `gen_random_uuid()`) for non-enumerable public identifiers, preventing ID guessing/IDOR enumeration.
- **Timestamps:** All timestamp columns use `TIMESTAMPTZ` stored in **UTC** (`created_at`, `updated_at`, `expires_at`, `prepared_at`).
- **Concurrency & Allocation Safety:** `food_donations` uses an optimistic locking `version BIGINT` column plus transactional row locking during match acceptance so `remaining_quantity` can never drop below `0`.
- **Soft Deletion / Auditability:** Financial/impact-relevant entities (`food_donations`, `food_requests`, `deliveries`, `safety_incidents`, `users`) preserve historical integrity via status enums and `audit_logs` rather than destructive hard deletes.

---

## 2. Main Entities & Responsibilities

| Table | Purpose | Key Constraints & Ownership |
| :--- | :--- | :--- |
| `users` | Core auth identity, hashed password, role, account status, email verification status, locale preference | `UNIQUE(email)`, `CHECK(role IN ('DONOR','BENEFICIARY','NGO','VOLUNTEER','ADMIN'))` |
| `refresh_tokens` | Rotating refresh token hashes, family ID, expiry, revocation status | `FK user_id -> users(id)`, `UNIQUE(token_hash)` |
| `user_profiles` | Shared display name, phone, district (25 SL districts), address, verification status | `PK/FK user_id -> users(id)` (1:1) |
| `ngo_profiles` | Registration number, org type, service capacity, admin verification timestamp & reviewer | `PK/FK user_id -> users(id)`, `UNIQUE(registration_number)` |
| `volunteer_profiles` | Availability status, vehicle type, service districts, completed delivery count | `PK/FK user_id -> users(id)` |
| `food_donations` | Surplus food listing, category, unit, `total_quantity`, `remaining_quantity`, `prepared_at`, `expires_at`, storage type, pickup window, coordinates, safety checklist flag, status, `version` | `FK donor_id -> users(id)`, `CHECK(remaining_quantity >= 0 AND remaining_quantity <= total_quantity)`, `CHECK(expires_at > created_at)` |
| `donation_images` | Cloudinary image URLs and `public_id` per donation | `FK donation_id -> food_donations(id)` |
| `food_requests` | Food request, category, unit, `required_quantity`, `fulfilled_quantity`, `beneficiaries_count`, `urgency_level`, dietary notes, district, `required_by`, status | `FK requester_id -> users(id)`, `CHECK(beneficiaries_count > 0)`, `CHECK(fulfilled_quantity >= 0)` |
| `food_matches` | Candidate or accepted pairing between donation and request, `allocated_quantity`, `match_score`, `score_breakdown` (JSONB), status | `FK donation_id -> food_donations(id)`, `FK request_id -> food_requests(id)`, `CHECK(allocated_quantity > 0)` |
| `deliveries` | Volunteer delivery execution for an accepted match, status timeline timestamps, pickup/delivery notes, receiver confirmation | `FK match_id -> food_matches(id)` (`UNIQUE`), `FK volunteer_id -> users(id)` (nullable until claimed) |
| `food_safety_incidents` | Unsafe food reports, recall actions, severity, resolution status, admin reviewer | `FK donation_id -> food_donations(id)`, `FK reported_by -> users(id)` |
| `nutrition_profiles` | Cached/reference nutritional estimates (calories, protein, carbs, fat, fiber, source label) per donation or reference item | `FK donation_id -> food_donations(id)` (nullable for reference catalog) |
| `notifications` | In-app notification records, type, read flag, metadata link | `FK user_id -> users(id)` |
| `feedback_ratings` | Rating (1–5), written comment, moderation status, linked delivery/donation | `FK author_id -> users(id)`, `FK delivery_id -> deliveries(id)` |
| `audit_logs` | Immutable security & admin audit trail (actor, action, target entity, metadata JSONB, IP, timestamp) | `FK actor_id -> users(id)` (nullable for system jobs) |

---

## 3. Initial Entity-Relationship Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : has
    USERS ||--|| USER_PROFILES : owns
    USERS ||--o| NGO_PROFILES : extends
    USERS ||--o| VOLUNTEER_PROFILES : extends
    USERS ||--o{ FOOD_DONATIONS : creates
    USERS ||--o{ FOOD_REQUESTS : submits
    USERS ||--o{ DELIVERIES : fulfills
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : triggers

    FOOD_DONATIONS ||--o{ DONATION_IMAGES : contains
    FOOD_DONATIONS ||--o| NUTRITION_PROFILES : estimates
    FOOD_DONATIONS ||--o{ FOOD_MATCHES : allocates
    FOOD_DONATIONS ||--o{ FOOD_SAFETY_INCIDENTS : flags

    FOOD_REQUESTS ||--o{ FOOD_MATCHES : receives
    FOOD_MATCHES ||--o| DELIVERIES : dispatches
    DELIVERIES ||--o{ FEEDBACK_RATINGS : rated_by

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string role
        string status
        boolean email_verified
        string preferred_locale
        timestamptz created_at
    }
    USER_PROFILES {
        uuid user_id PK,FK
        string full_name
        string phone
        string district
        string verification_status
    }
    FOOD_DONATIONS {
        uuid id PK
        uuid donor_id FK
        string title
        string category
        decimal total_quantity
        decimal remaining_quantity
        string unit
        string storage_type
        timestamptz expires_at
        string district
        string status
        bigint version
    }
    FOOD_REQUESTS {
        uuid id PK
        uuid requester_id FK
        string category
        decimal required_quantity
        decimal fulfilled_quantity
        string unit
        int beneficiaries_count
        string urgency_level
        string district
        timestamptz required_by
        string status
    }
    FOOD_MATCHES {
        uuid id PK
        uuid donation_id FK
        uuid request_id FK
        decimal allocated_quantity
        decimal match_score
        jsonb score_breakdown
        string status
    }
    DELIVERIES {
        uuid id PK
        uuid match_id FK,UK
        uuid volunteer_id FK
        string status
        timestamptz picked_up_at
        timestamptz delivered_at
        boolean receiver_confirmed
    }
```

---

## 4. Planned Indexing & Data Ownership Strategy

- **Indexes:**
  - `food_donations(status, district, expires_at)` for fast active donation search and expiry scheduler sweeps.
  - `food_requests(status, district, urgency_level, required_by)` for matching engine queries.
  - `food_matches(donation_id, status)` and `food_matches(request_id, status)`.
  - `deliveries(volunteer_id, status)` and `notifications(user_id, is_read, created_at DESC)`.
- **Ownership Rules:**
  - Every mutable table links cleanly to `users(id)` via `donor_id`, `requester_id`, `volunteer_id`, `author_id`, or `user_id`.
  - Beneficiary addresses and contact info live in `user_profiles` / `food_requests` and are projected out of public/donor DTOs via dedicated Mapper methods.
