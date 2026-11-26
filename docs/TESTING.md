# MediSlot Verification & Automated Testing Suite

MediSlot includes a comprehensive, multi-layer automated test suite that validates tenant isolation, concurrent slot holding, security boundaries, and end-to-end appointment lifecycles.

---

## 1. Test Architecture

The testing suite is built on **pytest** and **httpx** using FastAPI's asynchronous `AsyncClient`:

```
backend/tests/
├── conftest.py                       # Test database fixture, seed data, client setup
├── test_registration_and_auth.py     # Clinic registration, login, JWT validation, platform login
├── test_tenant_isolation.py          # Strict data segregation between distinct clinics
├── test_booking_and_concurrency.py   # Atomic slot holds and race-condition prevention
└── test_e2e_acceptance.py            # Complete 26-step master lifecycle workflow
```

---

## 2. Test Suites Summary

### 1. Registration & Authentication (`test_registration_and_auth.py`)
- `test_health_check`: Verifies the API is alive and reports `healthy`.
- `test_clinic_registration_and_login`: Tests new clinic registration, unique email constraints, and JWT login.
- `test_platform_admin_login`: Verifies pre-seeded platform admin authentication and RBAC permissions.

### 2. Tenant Isolation (`test_tenant_isolation.py`)
- `test_cross_tenant_access_denied`:
  - Registers two distinct clinics (`Clinic Alpha` and `Clinic Beta`).
  - Clinic Alpha creates an appointment and doctor.
  - Clinic Beta attempts to read Clinic Alpha's appointment using its own valid JWT.
  - **Verification**: Clinic Beta receives HTTP 404 (or 403), proving complete tenant isolation.

### 3. Booking Engine & Concurrency (`test_booking_and_concurrency.py`)
- `test_concurrent_slot_holds`:
  - Simulates two patients attempting to hold the exact same 30-minute slot simultaneously.
  - **Verification**: Exactly one hold succeeds (201 Created); the second request receives HTTP 409 Conflict.
  - Validates row-level locking and transaction isolation.

### 4. Comprehensive E2E Acceptance Workflow (`test_e2e_acceptance.py`)
Executes the full 26-step master lifecycle workflow:
1. Register new clinic.
2. Complete onboarding profile.
3. Configure clinic working hours (Monday-Sunday 09:00 - 17:00).
4. Add service ("General Consultation", 30 min, $100).
5. Add doctor ("Dr. Sarah Connor", Cardiology).
6. Link doctor to service.
7. Configure doctor weekly schedule.
8. Set up break (13:00 - 14:00 Lunch).
9. Retrieve public widget key.
10. Query widget configuration as public patient.
11. Search available slots for tomorrow.
12. Verify slot generation respects working hours, lunch break, and service duration.
13. Request 5-minute atomic slot hold.
14. Verify hold token and expiration timestamp.
15. Verify held slot is removed from available slot queries.
16. Attempt double-booking during active hold (verifies 409 Conflict).
17. Initiate OTP verification for patient phone.
18. Verify OTP using development simulator code (`123456`).
19. Confirm appointment with hold token and patient information.
20. Verify unique human-readable booking reference (`MED-YYYYMMDD-XXXX`).
21. Verify appointment state is `CONFIRMED`.
22. Verify appointment details in Clinic Admin Portal.
23. Update status to `CHECKED_IN`.
24. Reschedule appointment to a later slot.
25. Verify updated schedule and appointment audit history.
26. Complete appointment (`COMPLETED`).

---

## 3. Running Tests

To run the full automated test suite:

```bash
cd backend
python -m pytest -v
```

### Execution Output (Verified Passing)
```text
tests/test_registration_and_auth.py::test_health_check PASSED                    [ 12%]
tests/test_registration_and_auth.py::test_clinic_registration_and_login PASSED   [ 25%]
tests/test_registration_and_auth.py::test_platform_admin_login PASSED            [ 37%]
tests/test_tenant_isolation.py::test_cross_tenant_access_denied PASSED           [ 50%]
tests/test_booking_and_concurrency.py::test_concurrent_slot_holds PASSED        [ 62%]
tests/test_booking_and_concurrency.py::test_hold_expiration_and_release PASSED   [ 75%]
tests/test_booking_and_concurrency.py::test_confirm_booking_with_hold PASSED     [ 87%]
tests/test_e2e_acceptance.py::test_master_e2e_lifecycle PASSED                   [100%]

============================== 8 passed in 3.71s ==============================
```
