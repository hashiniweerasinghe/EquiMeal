# EquiMeal — Database Design & Implemented Foundation

- **Last Updated:** 2026-12-09 (Phase 03.2 — Database Foundation Completed)
- **Database Engine:** PostgreSQL 16 (`postgres:16.8-alpine`)
- **Schema Source of Truth:** Flyway SQL Migrations (`backend/src/main/resources/db/migration/`)
- **Hibernate Mode:** `spring.jpa.hibernate.ddl-auto: validate`

---

## 1. Core Design Standards & Approved Decisions

- **Incremental Schema Evolution (Approved Option A):** Phase 03.2 implements only `V2` and `V3` (10 foundational tables) alongside their JPA entities and repositories. Business tables for donations, requests, matching, volunteers, deliveries, notifications, nutrition, feedback, and settings (`V4`–`V7`, 16 future tables; 26 total platform tables) are deferred to their respective feature phases.
- **Primary Keys:** `UUID` (`gen_random_uuid()`) for user, token, transactional, and audit entities to prevent enumeration/IDOR; `SMALLSERIAL` for compact reference lookup tables (`districts`, `food_categories`, `allergens`).
- **Timestamps:** All timestamps use `TIMESTAMPTZ` stored in **UTC** and rendered in `Asia/Colombo` on the client.
- **Standardized Quantity Units (Approved):** Future donations and food requests use `KG`, `SERVINGS`, `PACKS`, and `LITERS`; matching requires compatible units without implicit cross-unit conversions.
- **Account Approval Policy (Approved):**
  - `DONOR`: Email verification; organization verification handled separately.
  - `BENEFICIARY`: Email verification.
  - `NGO`: Email verification + mandatory administrator approval.
  - `VOLUNTEER`: Email verification + mandatory administrator approval before delivery assignment or access to sensitive beneficiary information.
  - `ADMIN`: Secure manual provisioning only (no default admin seeded in Flyway; public registration blocked).
- **Food Safety & Allergen Semantics:**
  - `food_categories.default_storage_type` is informational guidance only, not guaranteed food safety.
  - Undeclared allergen data on future donations must always be treated as unknown, never as evidence that food is allergen-free.
- **Non-Destructive Lifecycle:** Historical/user entities use `ON DELETE RESTRICT` and status enums (`PENDING_VERIFICATION`, `ACTIVE`, `SUSPENDED`, `DEACTIVATED`) instead of cascading hard deletes.

---

## 2. Implemented Tables (Phase 03.2: 10 Tables)

### 2.1 `V2__create_reference_tables_and_seed.sql` (3 Tables)
| Table | Purpose | Key Constraints & Seed Data |
| :--- | :--- | :--- |
| `districts` | All 25 Sri Lankan districts across 9 provinces with ISO 3166-2:LK codes and district-center coordinates. | `UNIQUE(code)`, `UNIQUE(name_en)`, lat/lng bounds check; 25 districts seeded (`name_si`/`name_ta` `NULL` pending verified catalogs). |
| `food_categories` | Normalized food categories and default storage guidance. | `UNIQUE(code)`, `UNIQUE(name_en)`, `CHECK(default_storage_type IN ('AMBIENT','REFRIGERATED','FROZEN'))`; 8 categories seeded. |
| `allergens` | Standardized allergen reference catalog. | `UNIQUE(code)`, `UNIQUE(name_en)`; 9 allergens seeded. |

### 2.2 `V3__create_users_auth_and_profiles.sql` (7 Tables)
| Table | Purpose | Key Constraints & Ownership |
| :--- | :--- | :--- |
| `users` | Core auth identity, Argon2id hash, role, account status, email verification, locale, `@Version`. | `UNIQUE(email)`, `uq_users_email_lower` (`LOWER(email)`), `CHECK(role)`, `CHECK(status)`, `CHECK(preferred_locale IN ('en','si','ta'))`, `CHECK(updated_at >= created_at)`. |
| `refresh_tokens` | SHA-256 hashed rotating refresh tokens with family reuse detection. | `FK user_id -> users(id) ON DELETE CASCADE`, `UNIQUE(token_hash)`, `CHECK(expires_at > created_at)`, `FK replaced_by_token_id`. |
| `user_security_tokens` | SHA-256 hashed single-use email verification and password reset tokens. | `FK user_id -> users(id) ON DELETE CASCADE`, `UNIQUE(token_hash)`, `CHECK(token_type IN ('EMAIL_VERIFICATION','PASSWORD_RESET'))`, `CHECK(expires_at > created_at)`. |
| `user_profiles` | Shared 1:1 user contact and district profile. | Shared `PK/FK user_id -> users(id) ON DELETE RESTRICT`, `FK district_id -> districts(id) ON DELETE RESTRICT`. |
| `donor_profiles` | 1:1 Food Donor extension (`donor_type`, org name, optional verification). | Shared `PK/FK user_id -> users(id) ON DELETE RESTRICT`, `FK verified_by -> users(id) ON DELETE SET NULL`, verification-metadata consistency check. |
| `ngo_profiles` | 1:1 NGO extension requiring mandatory admin verification. | Shared `PK/FK user_id -> users(id) ON DELETE RESTRICT`, `UNIQUE(registration_number)`, `CHECK(capacity_servings IS NULL OR capacity_servings > 0)`, verification consistency check. |
| `audit_logs` | Immutable security and administrative audit log (`JSONB` metadata). | `FK actor_id -> users(id) ON DELETE SET NULL`, `idx_audit_logs_entity`, `idx_audit_logs_actor`. |

*(Cross-table rules enforced by application services: `donor_profiles` belongs only to `DONOR` users; `ngo_profiles` belongs only to `NGO` users; `verified_by` references an `ADMIN` user.)*

---

## 3. Implemented Entity-Relationship Diagram (V2 & V3)

```mermaid
erDiagram
    DISTRICTS ||--o{ USER_PROFILES : locates
    USERS ||--o{ REFRESH_TOKENS : holds
    USERS ||--o{ USER_SECURITY_TOKENS : verifies
    USERS ||--|| USER_PROFILES : owns
    USERS ||--o| DONOR_PROFILES : extends
    USERS ||--o| NGO_PROFILES : extends
    USERS ||--o{ AUDIT_LOGS : triggers

    DISTRICTS {
        smallint id PK
        string code UK
        string name_en UK
        string province
        numeric centroid_lat
        numeric centroid_lng
    }
    FOOD_CATEGORIES {
        smallint id PK
        string code UK
        string name_en UK
        string default_storage_type
        boolean is_perishable
        boolean active
    }
    ALLERGENS {
        smallint id PK
        string code UK
        string name_en UK
    }
    USERS {
        uuid id PK
        string email UK
        string password_hash
        string role
        string status
        boolean email_verified
        string preferred_locale
        bigint version
        timestamptz created_at
        timestamptz updated_at
    }
    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash UK
        uuid token_family_id
        timestamptz expires_at
        timestamptz revoked_at
    }
    USER_SECURITY_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash UK
        string token_type
        timestamptz expires_at
        timestamptz used_at
    }
    USER_PROFILES {
        uuid user_id PK,FK
        string full_name
        string phone
        smallint district_id FK
        string address_line
    }
    DONOR_PROFILES {
        uuid user_id PK,FK
        string donor_type
        string organization_name
        string verification_status
        uuid verified_by FK
    }
    NGO_PROFILES {
        uuid user_id PK,FK
        string organization_name
        string registration_number UK
        integer capacity_servings
        string verification_status
        uuid verified_by FK
    }
    AUDIT_LOGS {
        uuid id PK
        uuid actor_id FK
        string action
        string entity_type
        uuid entity_id
        jsonb metadata
        timestamptz created_at
    }
```

---

## 4. Phase 06.2 Extension & Future Planned Tables (11 Implemented + 15 Future = 26 Total)

- **Implemented (`V4` Volunteer Approval Foundation — 1 table):** `volunteer_profiles` (`user_id` shared PK referencing `users(id) ON DELETE RESTRICT`, `verification_status` defaulting to `PENDING`, `verified_by`, `verified_at`, `rejection_reason`, timestamps).
- **Stage 02 (`V5` Donations & Safety, `V6` Requests — 6 tables):** `food_donations`, `donation_images`, `donation_allergens`, `food_safety_incidents`, `food_requests`, `request_allergens`.
- **Stage 03 (`V7` Smart Distribution Extensions & Notifications — 6 tables + `volunteer_profiles` feature columns):** `volunteer_service_districts`, `food_matches` (with partial unique active-match index), `deliveries`, `delivery_status_history`, `notifications`, `notification_preferences` (plus future extension columns on `volunteer_profiles`).
- **Stage 04 (`V8` Nutrition, Feedback & Settings — 3 tables):** `nutrition_profiles`, `feedback_ratings`, `platform_settings`.

---

## 5. Remaining Open Business Rules (For Future Phases)

1. **NGO-Only Bulk Routing (Feature 04):** Whether large commercial/hotel surplus donations must route strictly through verified NGOs vs. direct beneficiary matching.
2. **Minimum Expiry Buffer (Feature 02/09):** Minimum remaining shelf-life threshold (e.g., 2 hours for cooked meals, 24 hours for dry goods) to block new donations/matches.
3. **Sri Lankan Nutrition Dataset Source (Feature 05):** Curated local dish/staple mapping table paired with USDA FoodData Central.
4. **Public Map Privacy Radius (Feature 06):** Confirming Divisional Secretariat vs. District centroid masking rules.
