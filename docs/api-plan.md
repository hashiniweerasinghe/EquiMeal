# EquiMeal — REST API Plan

**Base URL Prefix:** `/api/v1`  
**Format:** JSON (`application/json`), multipart (`multipart/form-data`) for image uploads where applicable  
**Documentation:** Springdoc OpenAPI 3 (`/swagger-ui.html`, `/v3/api-docs`)  
**Security:** Bearer JWT (`Authorization: Bearer <token>`) + HttpOnly Refresh Cookie

---

## 1. API Design Standards

- **Consistent Naming:** Plural nouns, kebab-case paths, standard HTTP verbs (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`).
- **Standard Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request` (validation), `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (e.g., concurrent stock allocation / invalid state transition), `429 Too Many Requests`.
- **Pagination:** All list endpoints return `{ content, page, size, totalElements, totalPages, last }`.

---

## 2. Planned Endpoint Groups by Feature Module

### 2.1 Authentication & Profile (`/api/v1/auth`, `/api/v1/users`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register Donor, Beneficiary, NGO, or Volunteer (rejects `ADMIN`) |
| `POST` | `/api/v1/auth/verify-email` | Public | Verify account email via token |
| `POST` | `/api/v1/auth/login` | Public | Authenticate & issue JWT + rotating refresh cookie |
| `POST` | `/api/v1/auth/refresh` | Cookie | Rotate refresh token & issue new access token |
| `POST` | `/api/v1/auth/logout` | Authenticated | Revoke refresh token family |
| `POST` | `/api/v1/auth/forgot-password` | Public | Send password reset email |
| `POST` | `/api/v1/auth/reset-password` | Public | Reset password with valid reset token |
| `GET` | `/api/v1/users/me` | Authenticated | Fetch own profile & verification status |
| `PUT` | `/api/v1/users/me` | Authenticated | Update own profile, district, locale |

### 2.2 Food Donations (`/api/v1/donations`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/donations` | Public / Auth | Search, filter (district, category, dietary, storage), paginate available donations |
| `GET` | `/api/v1/donations/{id}` | Public / Auth | Donation details, safety checklist summary, remaining quantity |
| `GET` | `/api/v1/donations/my` | `DONOR` | List donor's own donation history |
| `POST` | `/api/v1/donations` | `DONOR` | Create donation with mandatory safety checklist |
| `PUT` | `/api/v1/donations/{id}` | `DONOR` (Own) | Edit unallocated details of active donation |
| `POST` | `/api/v1/donations/{id}/images` | `DONOR` (Own) | Upload/attach food image via Cloudinary |
| `PATCH` | `/api/v1/donations/{id}/cancel` | `DONOR` (Own), `ADMIN` | Cancel donation if safe to cancel |

### 2.3 Food Requests (`/api/v1/requests`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/requests/my` | `BENEFICIARY`, `NGO` | List own food requests |
| `GET` | `/api/v1/requests/summary` | `DONOR`, `ADMIN` | Anonymized district/category demand summary (no PII) |
| `POST` | `/api/v1/requests` | `BENEFICIARY`, `NGO` | Submit new food request |
| `PUT` | `/api/v1/requests/{id}` | Owner | Update request details |
| `PATCH` | `/api/v1/requests/{id}/cancel` | Owner, `ADMIN` | Cancel open request |

### 2.4 Smart Matching (`/api/v1/matches`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/matches/recommendations` | `DONOR`, `BENEFICIARY`, `NGO` | Ranked match suggestions with explainable score breakdown |
| `POST` | `/api/v1/matches` | `BENEFICIARY`, `NGO`, `DONOR` | Propose or accept match & atomically reserve quantity |
| `PATCH` | `/api/v1/matches/{id}/accept` | Counterparty / Receiver | Confirm match reservation |
| `PATCH` | `/api/v1/matches/{id}/reject` | Involved Party | Decline match & release held quantity if applicable |

### 2.5 Volunteer & Delivery Tracking (`/api/v1/volunteers`, `/api/v1/deliveries`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `PUT` | `/api/v1/volunteers/me/availability` | `VOLUNTEER` | Update availability & service districts |
| `GET` | `/api/v1/deliveries/available` | `VOLUNTEER` | Browse open pickup/delivery tasks in service area |
| `GET` | `/api/v1/deliveries/my` | `VOLUNTEER`, `DONOR`, `BENEFICIARY`, `NGO` | List role-relevant deliveries |
| `POST` | `/api/v1/deliveries/{id}/claim` | `VOLUNTEER` | Claim an unassigned delivery task |
| `PATCH` | `/api/v1/deliveries/{id}/status` | `VOLUNTEER` (Assigned) | Advance status (`PICKED_UP`, `IN_TRANSIT`, `DELIVERED`, `FAILED`) |
| `PATCH` | `/api/v1/deliveries/{id}/confirm-receipt` | `BENEFICIARY`, `NGO` (Owner) | Confirm safe delivery receipt |

### 2.6 Food Safety, Nutrition, Maps, Notifications, Feedback, Chatbot, Analytics & Admin
- **Safety:** `POST /api/v1/safety/reports` (report unsafe food), `PATCH /api/v1/admin/safety/donations/{id}/recall` (`ADMIN`).
- **Nutrition:** `GET /api/v1/nutrition/donations/{id}` (per serving/100g estimates), `GET /api/v1/nutrition/gaps` (district/community gap summary).
- **Maps:** `GET /api/v1/map/donations`, `GET /api/v1/map/ngos`, `GET /api/v1/map/demand-heatmap` (district-aggregated only).
- **Notifications:** `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{id}/read`, `PUT /api/v1/notifications/preferences`.
- **Feedback:** `POST /api/v1/feedback`, `GET /api/v1/feedback/donor/{donorId}`.
- **Chatbot:** `POST /api/v1/chatbot/message` (authenticated/rate-limited backend proxy).
- **Analytics:** `GET /api/v1/analytics/overview`, `GET /api/v1/analytics/districts`, `GET /api/v1/analytics/export?format=csv|pdf` (`ADMIN` / scoped impact endpoints).
- **Admin:** `GET /api/v1/admin/users`, `PATCH /api/v1/admin/verifications/{userId}`, `GET /api/v1/admin/audit-logs`, `PUT /api/v1/admin/settings`.
