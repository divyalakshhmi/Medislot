# MediSlot Security Architecture & Tenant Isolation

MediSlot is designed for healthcare scheduling environments where multi-tenant data segregation, access control, and transactional integrity are paramount.

---

## 1. Multi-Tenant Isolation Model

### Strategy: Logical Partitioning with Strict Scoping
MediSlot uses a shared database with discriminator-column row-level isolation (`clinic_id`).

```
                              ┌───────────────────────────────────┐
                              │     MediSlot Request Router       │
                              └─────────────────┬─────────────────┘
                                                │
                                    Extracts Tenant Context
                                    (JWT or X-Widget-Key)
                                                │
                      ┌─────────────────────────┴─────────────────────────┐
                      ▼                                                   ▼
         ┌─────────────────────────┐                         ┌─────────────────────────┐
         │   Tenant A (ABC Dental) │                         │  Tenant B (XYZ Medical) │
         │   clinic_id: 1111...    │                         │  clinic_id: 2222...     │
         └────────────┬────────────┘                         └────────────┬────────────┘
                      │                                                   │
                      └─────────────────────────┬─────────────────────────┘
                                                │
                                                ▼
                               ┌─────────────────────────────────┐
                               │   PostgreSQL Database Engine    │
                               │  WHERE clinic_id = :clinic_id   │
                               └─────────────────────────────────┘
```

### Enforcement Rules:
1. **Authenticated Requests**: All queries automatically filter by `clinic_id` extracted from the authenticated admin user's JWT.
2. **Public Widget Requests**: All slot queries, holds, and bookings filter by `clinic_id` resolved from the public widget key (`X-Widget-Key`).
3. **Cross-Tenant Prevention**:
   - Accessing another tenant's resource ID (e.g. `GET /appointments/{id}`) produces an immediate `404 Not Found` rather than `403 Forbidden`, preventing tenant enumeration attacks.
   - Verified by automated tests in `backend/tests/test_tenant_isolation.py`.

---

## 2. Authentication & Authorization

### Password Security: Argon2id
All passwords are encrypted using **Argon2id** (via `passlib[argon2]`):
- Memory cost: 65,536 KiB
- Time cost: 3 iterations
- Parallelism: 4 lanes
- Immune to GPU-assisted brute force attacks.

### Token Authentication: PyJWT
- Algorithm: HMAC-SHA256 (`HS256`).
- Expiration: Configurable via `ACCESS_TOKEN_EXPIRE_MINUTES` (default: 60 minutes).
- Payload contains user ID, email, role, and associated `clinic_id`.

### Role-Based Access Control (RBAC)
- `PLATFORM_ADMIN`: Global platform oversight, clinic status management, platform-wide metrics. Cannot modify clinic schedules or patient notes.
- `CLINIC_ADMIN`: Full authority over own clinic's doctors, schedules, services, appointments, and integrations. Zero access to other clinics or platform administration.
- `PUBLIC_USER` (Widget): Ephemeral access limited strictly to availability lookup, 5-minute slot holding, and booking creation for the specific clinic identified by `X-Widget-Key`.

---

## 3. Concurrency Protection & Double Booking Prevention

### Problem
In high-concurrency healthcare environments, two patients might attempt to book the same doctor's 9:00 AM slot at the exact same second.

### MediSlot Solution: 5-Minute Atomic Slot Holds
1. **Row-Level Locking**: When a slot is requested for hold, MediSlot executes a database transaction with `FOR UPDATE` locking on doctor schedules and existing holds.
2. **Overlap Check**: Checks whether any existing hold or confirmed appointment overlaps:
   ```sql
   SELECT id FROM slot_holds 
   WHERE clinic_id = :clinic_id 
     AND doctor_id = :doctor_id 
     AND is_released = FALSE 
     AND expires_at > NOW() 
     AND (slot_start < :new_end AND slot_end > :new_start)
   FOR UPDATE;
   ```
3. **Atomic Reservation**: If no collision exists, a hold record is written with `expires_at = NOW() + INTERVAL '5 minutes'`.
4. **Token Verification**: Booking confirmation requires the valid, unexpired `hold_token`. If the hold expires before confirmation, the slot is immediately released back to the general availability pool.
5. **Concurrency Test**: Verified under automated simulated concurrent requests in `backend/tests/test_booking_and_concurrency.py`.

---

## 4. AI Guardrails & Injection Prevention

MediSlot's AI booking assistant uses Gemini function calling with zero direct database execution:
- **Allowlisted Tools Only**: Gemini can only execute 16 strictly typed Python functions (`backend/app/ai/tools.py`).
- **Backend-Enforced Context**: Even if a prompt injection attempts to supply another clinic's ID, the tool dispatcher (`backend/app/ai/dispatcher.py`) injects the verified `clinic_id` from the session context, overriding any LLM argument.
- **Input Sanitization**: All patient inputs (names, phones, notes) are sanitized and validated through Pydantic V2 schemas before hitting the database.

---

## 5. Network & Browser Security

- **CORS Policy**: Configured to permit authorized origins for administrative portals while allowing public origins for widget embedding.
- **Zero Inline Secrets**: No sensitive tokens or secrets are exposed in client-side bundles or `widget.js`.
- **Audit Logging**: Sensitive administrative actions (doctor deletion, schedule override, appointment cancellation) write immutable audit records to `audit_logs`.
