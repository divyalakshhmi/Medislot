# MediSlot REST API Reference

The MediSlot API is organized around RESTful conventions. It uses standard HTTP response codes, authentication via JSON Web Tokens (JWT), and returns JSON-encoded responses.

Base URL: `http://localhost:8000/api/v1`

---

## 1. Authentication & Security Headers

### Clinic Admin & Platform Admin Authentication
All protected administrative endpoints require a Bearer token in the `Authorization` header:
```http
Authorization: Bearer <jwt_access_token>
```

### Public Widget Authentication
Public endpoints accessed by the embeddable chat widget authenticate using the clinic's public widget key in the `X-Widget-Key` header or query parameter:
```http
X-Widget-Key: mwk_abcdentaldemo1234567890abcdef
```

---

## 2. Authentication Endpoints (`/auth`)

### 1. Register Clinic & Admin
- **POST** `/auth/clinic/register`
- **Auth**: Public
- **Request Body**:
```json
{
  "clinic_name": "Smile Care Dental",
  "admin_name": "Dr. Sarah Jenkins",
  "email": "sarah@smilecare.com",
  "phone": "+15551234567",
  "password": "SecurePassword123!"
}
```
- **Response** (201 Created):
```json
{
  "access_token": "eyJhbGciOi...",
  "token_type": "bearer",
  "clinic_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "role": "CLINIC_ADMIN"
}
```

### 2. Clinic Admin Login
- **POST** `/auth/clinic/login`
- **Auth**: Public
- **Request Body**:
```json
{
  "email": "admin@abcdental.com",
  "password": "ClinicAdmin123!"
}
```
- **Response** (200 OK):
```json
{
  "access_token": "eyJhbGciOi...",
  "token_type": "bearer",
  "role": "CLINIC_ADMIN",
  "user": {
    "id": "...",
    "email": "admin@abcdental.com",
    "name": "Dr. Alex Vance",
    "clinic_id": "..."
  }
}
```

### 3. Platform Admin Login
- **POST** `/auth/platform/login`
- **Auth**: Public
- **Request Body**:
```json
{
  "email": "admin@medislot.com",
  "password": "AdminPassword123!"
}
```
- **Response** (200 OK):
```json
{
  "access_token": "eyJhbGciOi...",
  "token_type": "bearer",
  "role": "PLATFORM_ADMIN",
  "user": {
    "id": "...",
    "email": "admin@medislot.com",
    "name": "Platform Administrator"
  }
}
```

### 4. Current User Profile
- **GET** `/auth/me`
- **Auth**: Bearer Token
- **Response** (200 OK): Returns user details and role.

---

## 3. Clinic Management & Onboarding (`/clinics`)

### 1. Get Clinic Profile
- **GET** `/clinics/me`
- **Auth**: Bearer Token (Clinic Admin)
- **Response** (200 OK): Full clinic metadata, settings, widget configuration, and integration states.

### 2. Update Clinic Profile
- **PUT** `/clinics/me`
- **Auth**: Bearer Token (Clinic Admin)

### 3. Get Onboarding Progress
- **GET** `/clinics/onboarding`
- **Auth**: Bearer Token (Clinic Admin)
- **Response** (200 OK):
```json
{
  "clinic_id": "...",
  "current_step": 1,
  "is_completed": false,
  "step_1_profile": true,
  "step_2_services": false,
  "step_3_doctors": false,
  "step_4_schedules": false,
  "step_5_scheduling_mode": false,
  "step_6_integrations": false,
  "step_7_chatbot": false,
  "step_8_launch": false
}
```

### 4. Save Onboarding Step
- **POST** `/clinics/onboarding/step/{step_number}`
- **Auth**: Bearer Token (Clinic Admin)
- **Request Body**: Step-specific payload (e.g. clinic profile update, scheduling mode selection, widget brand color).

---

## 4. Doctors (`/doctors`)

### 1. List Doctors
- **GET** `/doctors`
- **Auth**: Bearer Token (Clinic Admin)
- **Response** (200 OK): Array of doctors belonging to the authenticated clinic.

### 2. Create Doctor
- **POST** `/doctors`
- **Auth**: Bearer Token (Clinic Admin)
- **Request Body**:
```json
{
  "name": "Dr. Jane Smith",
  "specialization": "Orthodontics",
  "email": "jane@abcdental.com",
  "phone": "+15559876543",
  "is_active": true
}
```

### 3. Doctor Schedules
- **GET** `/doctors/{id}/schedules`
- **POST** `/doctors/{id}/schedules`
- **Auth**: Bearer Token (Clinic Admin)

### 4. Doctor Time-Off / Leave
- **GET** `/doctors/{id}/leaves`
- **POST** `/doctors/{id}/leaves`
- **Auth**: Bearer Token (Clinic Admin)

---

## 5. Services (`/services`)

### 1. List Services
- **GET** `/services`
- **Auth**: Bearer Token (Clinic Admin)

### 2. Create Service
- **POST** `/services`
- **Auth**: Bearer Token (Clinic Admin)
- **Request Body**:
```json
{
  "name": "Teeth Cleaning & Polish",
  "description": "Routine dental prophylaxis and examination",
  "duration_minutes": 30,
  "buffer_before_minutes": 5,
  "buffer_after_minutes": 10,
  "price": 85.00,
  "currency": "USD",
  "is_active": true
}
```

---

## 6. Appointments (`/appointments`)

### 1. List Appointments
- **GET** `/appointments?date_from=2026-03-01&date_to=2026-03-31&status=CONFIRMED`
- **Auth**: Bearer Token (Clinic Admin)

### 2. Get Appointment Details
- **GET** `/appointments/{id}`
- **Auth**: Bearer Token (Clinic Admin)
- **Response** (200 OK): Comprehensive appointment details with patient, doctor, service snapshot, and audit timeline.

### 3. Update Appointment Status
- **PATCH** `/appointments/{id}/status`
- **Auth**: Bearer Token (Clinic Admin)
- **Request Body**: `{"status": "CONFIRMED"}` (or `CHECKED_IN`, `COMPLETED`, `CANCELLED`, `NO_SHOW`)

### 4. Reschedule Appointment
- **POST** `/appointments/{id}/reschedule`
- **Auth**: Bearer Token (Clinic Admin)
- **Request Body**:
```json
{
  "new_start_time": "2026-03-22T14:00:00Z",
  "new_end_time": "2026-03-22T14:30:00Z",
  "doctor_id": "...",
  "reason": "Patient requested earlier time"
}
```

### 5. Cancel Appointment
- **POST** `/appointments/{id}/cancel`
- **Auth**: Bearer Token (Clinic Admin)
- **Request Body**: `{"reason": "Doctor emergency"}`

---

## 7. Patients (`/patients`)

### 1. Search & List Patients
- **GET** `/patients?search=Jane`
- **Auth**: Bearer Token (Clinic Admin)

### 2. Get Patient History
- **GET** `/patients/{id}`
- **Auth**: Bearer Token (Clinic Admin)

---

## 8. Integrations (`/integrations`)

### 1. Get Integration Health & Status
- **GET** `/integrations`
- **Auth**: Bearer Token (Clinic Admin)
- **Response** (200 OK): Status for Google Calendar, Twilio Verify, Razorpay, and Mock Clinic API.

### 2. Connect / Configure Integration
- **POST** `/integrations/{type}/connect`
- **Auth**: Bearer Token (Clinic Admin)

### 3. Trigger Sync
- **POST** `/integrations/{type}/sync`
- **Auth**: Bearer Token (Clinic Admin)

---

## 9. Platform Admin (`/platform`)

### 1. Global Platform Stats
- **GET** `/platform/stats`
- **Auth**: Bearer Token (Platform Admin)
- **Response** (200 OK): Total clinics, total appointments, active widgets, system health metrics.

### 2. List All Clinics
- **GET** `/platform/clinics`
- **Auth**: Bearer Token (Platform Admin)

### 3. Update Clinic Operational Status
- **PATCH** `/platform/clinics/{id}/status`
- **Auth**: Bearer Token (Platform Admin)
- **Request Body**: `{"status": "ACTIVE"}` (or `SUSPENDED`, `ONBOARDING`)

---

## 10. Public Widget & Booking APIs (`/public`)

These endpoints are called by the embeddable chat widget or public booking page. They require either the `X-Widget-Key` header or `?widget_key=` query parameter.

### 1. Get Widget Configuration & Clinic Branding
- **GET** `/public/widget/config`
- **Auth**: Public (`X-Widget-Key`)
- **Response** (200 OK):
```json
{
  "clinic_name": "ABC Dental Clinic",
  "widget_title": "Book with MediSlot Assistant",
  "primary_color": "#0284c7",
  "greeting_message": "Hello! How can I help you schedule an appointment today?",
  "services": [...]
}
```

### 2. Query Real-Time Available Slots
- **GET** `/public/slots?service_id=...&date=2026-03-25`
- **Auth**: Public (`X-Widget-Key`)
- **Response** (200 OK):
```json
{
  "date": "2026-03-25",
  "slots": [
    {
      "start_time": "2026-03-25T09:00:00Z",
      "end_time": "2026-03-25T09:30:00Z",
      "doctor_id": "...",
      "doctor_name": "Dr. Alex Vance",
      "available": true
    }
  ]
}
```

### 3. Create 5-Minute Atomic Slot Hold
- **POST** `/public/hold-slot`
- **Auth**: Public (`X-Widget-Key`)
- **Request Body**:
```json
{
  "doctor_id": "...",
  "service_id": "...",
  "slot_start": "2026-03-25T09:00:00Z",
  "slot_end": "2026-03-25T09:30:00Z",
  "patient_identifier": "+15551234567"
}
```
- **Response** (201 Created):
```json
{
  "hold_token": "hold_abc123xyz...",
  "expires_at": "2026-03-25T09:05:00Z",
  "expires_in_seconds": 300
}
```

### 4. Confirm Booking
- **POST** `/public/book`
- **Auth**: Public (`X-Widget-Key`)
- **Request Body**:
```json
{
  "hold_token": "hold_abc123xyz...",
  "patient_name": "Alice Cooper",
  "patient_phone": "+15551234567",
  "patient_email": "alice@example.com",
  "reason_for_visit": "Routine cleaning and checkup",
  "notes": "Prefers morning slots"
}
```
- **Response** (201 Created):
```json
{
  "booking_reference": "MED-20260325-1042",
  "status": "CONFIRMED",
  "appointment_id": "...",
  "start_time": "2026-03-25T09:00:00Z",
  "service_name": "Teeth Cleaning & Polish",
  "doctor_name": "Dr. Alex Vance"
}
```

### 5. Conversational AI Agent Interaction
- **POST** `/public/chat`
- **Auth**: Public (`X-Widget-Key`)
- **Request Body**:
```json
{
  "session_id": "chat_session_uuid",
  "message": "Do you have any openings for a dental checkup next Tuesday?"
}
```
- **Response** (200 OK):
```json
{
  "reply": "Yes! Dr. Alex Vance has openings at 9:00 AM, 10:30 AM, and 2:00 PM next Tuesday. Would you like me to hold the 9:00 AM slot for you?",
  "actions_performed": ["get_available_slots"]
}
```
