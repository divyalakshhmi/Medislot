# MediSlot Platform Architecture

MediSlot is a multi-tenant, AI-powered clinic appointment booking platform designed for healthcare practices.

```
                              ┌────────────────────────────────────────┐
                              │            PATIENT / BROWSER           │
                              │  (Visits Clinic Website with Widget)   │
                              └───────────────────┬────────────────────┘
                                                  │
                                                  │ Loads widget.js & communicates
                                                  │ with public widget_key
                                                  ▼
┌───────────────────────────────┐     ┌────────────────────────────────────────┐
│     CLINIC ADMIN PORTAL       │     │          FASTAPI BACKEND API           │
│ (Dashboard, Doctors, Services,│────▶│ (/api/v1/public, /clinic, /platform)   │
│  Schedules, Onboarding, Stats)│     └───────────────────┬────────────────────┘
└───────────────────────────────┘                         │
                                                          │ Enforces Tenant Scoping
                                                          ▼
┌───────────────────────────────┐     ┌────────────────────────────────────────┐
│        GOOGLE GEMINI          │     │        TRANSACTIONAL ENGINE            │
│ (Function Calling & Natural   │◀───▶│ - Deterministic Availability           │
│  Language Dialogue Processing)│     │ - 5-Minute Slot Holds & Locking        │
└───────────────────────────────┘     │ - State Machine Workflow               │
                                      └───────────────────┬────────────────────┘
                                                          │
                                     ┌────────────────────┴────────────────────┐
                                     ▼                                         ▼
                        ┌─────────────────────────┐               ┌─────────────────────────┐
                        │   POSTGRESQL DATABASE   │               │   PLUGGABLE ADAPTERS    │
                        │ - Strict Tenant Scoping │               │ - MediSlot DB Engine    │
                        │ - Immutable Snapshots   │               │ - Google Calendar OAuth │
                        │ - Row-Level Locks       │               │ - XYZ Mock REST API     │
                        └─────────────────────────┘               └─────────────────────────┘
```

## Core Architectural Pillars

### 1. Multi-Tenant Security & Scoping
- **Clinic Admin Scoping**: Identity resolved from authenticated JWT token. Every query is filtered with `WHERE clinic_id = :clinic_id`.
- **Public Widget Scoping**: Tenant context resolved strictly from the public `widget_key`. The backend NEVER trusts a client-supplied clinic ID.
- **Platform Admin Separation**: Platform administrators authenticate against separate credentials and endpoints (`/api/v1/platform/`).

### 2. Deterministic Availability Engine
Gemini is **never** permitted to calculate or hallucinate availability.
The backend availability engine evaluates:
1. Clinic operating timezone (`Asia/Kolkata` by default).
2. Clinic booking lead time and maximum booking horizon.
3. Clinic holidays.
4. Clinician-specific weekly shifts.
5. Clinician lunch and personal breaks.
6. Clinician time off / leave.
7. Existing active appointments (`CONFIRMED`, `PENDING_VERIFICATION`, `PENDING_PAYMENT`, `HOLD`).
8. Active unexpired slot holds (`expires_at > now`).

### 3. Concurrency Protection & 5-Minute Slot Holds
When a patient selects a time slot, the backend atomically:
1. Re-verifies slot availability with row-level locks.
2. Acquires an exclusive temporary `SlotHold` with a 5-minute expiration timestamp.
3. Rejects any concurrent hold attempt by other patients with a descriptive error.
4. Auto-cleans expired holds.

### 4. Controlled AI Tool Execution
FastAPI controls the function calling loop:
1. Model requests an allowlisted tool (`hold_slot`, `get_available_slots`, etc.).
2. FastAPI validates arguments locally against Pydantic models.
3. Backend verifies clinic ownership and business rules.
4. Structured tool result is provided back to Gemini to synthesize patient response.

### 5. Pluggable Clinic Scheduling Adapters
Standard interface `BaseClinicAdapter` allows clinics to seamlessly operate via:
- `MediSlotDatabaseAdapter`: Full PostgreSQL transactional engine.
- `GoogleCalendarAdapter`: Syncs events with Google Calendar using OAuth 2.0.
- `MockClinicRestAdapter`: Simulates third-party EHR practice management REST APIs.
