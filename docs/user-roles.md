# EquiMeal — User Roles & Authorization Matrix

---

## 1. Role Definitions

| Role Code | Display Name | Who They Are | Account Creation |
| :--- | :--- | :--- | :--- |
| `DONOR` | **Food Donor** | Hotels, restaurants, supermarkets, farms, caterers, and individuals with surplus food. | Public registration + email verification (+ optional/badge Admin verification). |
| `BENEFICIARY` | **Beneficiary** | Vulnerable individuals, families, and community representatives requesting food assistance. | Public registration + email verification. Identity/address masked from public views. |
| `NGO` | **NGO / Organization** | Registered charities and community organizations coordinating collection and distribution. | Public registration + email verification + **mandatory Admin verification** before full operational privileges. |
| `VOLUNTEER` | **Volunteer** | Individuals assisting with food pickup, transportation, and delivery. | Public registration + email verification + service area configuration. |
| `ADMIN` | **System Administrator** | Authorized platform administrators overseeing verification, safety, moderation, and analytics. | **Seeded / internal creation only.** Public registration for `ADMIN` is strictly blocked. |

---

## 2. Role Verification & State Transitions

```mermaid
flowchart LR
    R["Public Registration"] --> EV["Email Verification Pending"]
    EV -->|"Verify Email"| ACTIVE["Active Basic Account"]
    ACTIVE -->|"NGO / Donor Verification Request"| PV["Pending Admin Verification"]
    PV -->|"Admin Approves"| VERIFIED["Verified Account Badge / Full NGO Access"]
    PV -->|"Admin Rejects"| REJECTED["Verification Rejected (Reason Logged)"]
    ACTIVE -->|"Admin Suspends"| SUSPENDED["Suspended (Tokens Revoked)"]
```

---

## 3. Role Permission Matrix

Legend: **C** = Create, **R** = Read, **U** = Update, **D** = Delete/Cancel, **Own** = Own records only, **Assigned** = Assigned tasks only, **Pub** = Public/safe summary only, **—** = Forbidden (`403 Forbidden`).

| Resource / Capability | `DONOR` | `BENEFICIARY` | `NGO` | `VOLUNTEER` | `ADMIN` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Own Profile & Preferences** | R, U | R, U | R, U | R, U | R, U |
| **Other Users' Private PII** | — | — | — | Drop-off contact/address for assigned delivery only | R (audited) |
| **Public Food Donations** | R (all available) | R (all available) | R (all available) | R (available/assigned) | R (all) |
| **Manage Food Donations** | C, R, U, D (Own) | — | — (or C if NGO redistributes surplus)* | — | R, U (moderate/recall) |
| **Food Requests** | R (anonymized demand/match summary) | C, R, U, D (Own) | C, R, U, D (Own / community) | — | R, U (moderate) |
| **Smart Match Recommendations** | R, Accept/Reject (Own donations) | R, Accept/Reject (Own requests) | R, Accept/Reject (Own requests) | — | R (all), Override/Cancel |
| **Volunteer Profile & Availability** | — | — | — | C, R, U (Own) | R, U |
| **Delivery Tasks** | R (Own donation pickups), Confirm handoff | R (Own incoming), Confirm receipt | R (Own incoming), Confirm receipt | R (available in area), Accept/Reject, Update status (Assigned) | R, Reassign, Cancel |
| **Food Safety Reports / Recalls** | C (report issue on own), R (Own) | C (report unsafe food) | C (report unsafe food) | C (report unsafe food at pickup) | R, U (review, recall, resolve) |
| **Notifications** | R, U (Own) | R, U (Own) | R, U (Own) | R, U (Own) | R, U (Own) + System Broadcast |
| **Nutrition Hub & Estimates** | R | R | R | R | R, U (reference entries) |
| **AI Chatbot** | Use (Own context) | Use (Own context) | Use (Own context) | Use (Own context) | Use + Monitor usage |
| **Feedback & Ratings** | R (received/public), C (delivery rating) | C (Own received), R | C (Own received), R | C (handoff issue), R (Own) | R, Moderate (Hide/Remove) |
| **Platform-Wide Analytics** | Own impact summary | Own support summary | Own org impact summary | Own contribution stats | Full System Analytics + Exports |
| **User / NGO / Donor Verification** | — | — | — | — | R, Approve, Reject, Suspend |
| **Audit Logs & Platform Settings** | — | — | — | — | R, U |

*\*Note: Whether NGOs can also create surplus redistribution donations is flagged in Unresolved Business Requirements; initially `DONOR` owns donation creation.*

---

## 4. Backend Authorization & Ownership Rules

1. **Method-Level & Route-Level Security:** Spring Security filter chain validates JWT signature, expiration, and account `status == ACTIVE` before `@PreAuthorize` checks role permissions.
2. **Ownership Enforcement (IDOR Prevention):** Every `GET`, `PUT`, `PATCH`, and `DELETE` on user-owned resources (`Donation`, `FoodRequest`, `Match`, `Delivery`, `Notification`, `Feedback`) verifies `resource.ownerId == currentUser.id` unless the caller holds `ROLE_ADMIN`.
3. **State-Transition Guards:**
   - Donors cannot edit a donation's quantity below already-reserved quantity.
   - Volunteers can only update delivery status for deliveries assigned to them, following valid state transitions (`ASSIGNED -> PICKED_UP -> IN_TRANSIT -> DELIVERED`).
   - Only `ADMIN` can change user roles, verify NGOs, recall unsafe donations across users, or view audit logs.
4. **Beneficiary Privacy Protection:**
   - Public donation/map endpoints **never** return beneficiary names, phone numbers, dietary conditions, or exact GPS coordinates.
   - Request locations on public heatmaps are aggregated to District / Divisional Secretariat level.
   - Exact delivery instructions and contact details are released solely to the assigned `VOLUNTEER` during an active delivery and masked again after completion.

---

## 5. Planned Role-Specific Dashboards

- **Food Donor Dashboard:** Active donations, expiring-soon alerts, pending match requests, pickup schedule, waste prevented (kg), feedback score.
- **Beneficiary Dashboard:** Active food requests, matched donations awaiting receipt, delivery timeline, nutrition summary, quick-request form.
- **NGO Dashboard:** Organization verification status, community food requests, bulk match allocations, incoming deliveries, distribution impact metrics.
- **Volunteer Dashboard:** Availability toggle, nearby open delivery tasks, active assigned deliveries, status update actions, hours/deliveries completed.
- **Admin Dashboard:** Verification queue (NGOs/Donors), food safety incidents & recalls, flagged donations/requests/feedback, user management, district analytics, audit logs.
