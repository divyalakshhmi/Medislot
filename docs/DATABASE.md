# MediSlot Database Schema & Model Reference

MediSlot uses a normalized PostgreSQL 16 schema managed via SQLAlchemy 2.x and Alembic migrations.

---

## 1. Platform & Authentication
- **`platform_admins`**: MediSlot internal operators.
  - `id` (UUID PK), `email` (Unique), `hashed_password` (Argon2id), `full_name`, `is_active`, `created_at`, `updated_at`.
- **`clinics`**: Master tenant table.
  - `id` (UUID PK), `name`, `slug` (Unique), `clinic_type`, `phone`, `email`, `address`, `city`, `state`, `country`, `timezone`, `status` (`ACTIVE`, `SUSPENDED`, `DEACTIVATED`, `PENDING_VERIFICATION`), `onboarding_status` (`INCOMPLETE`, `COMPLETED`).
- **`clinic_admins`**: Clinic staff and administrators.
  - `id` (UUID PK), `clinic_id` (FK), `full_name`, `email` (Unique), `phone`, `hashed_password`, `role` (`ADMIN`, `STAFF`), `is_active`, `is_verified`.
- **`verification_records`**: OTP codes for clinic registration verification.
  - `id` (UUID PK), `clinic_id` (FK), `target`, `code_hash`, `expires_at`, `verified_at`, `attempts_count`.

---

## 2. Clinic Configuration & Widgets
- **`clinic_settings`**: Operational rules.
  - `id` (UUID PK), `clinic_id` (FK Unique), `booking_lead_time_minutes`, `max_booking_horizon_days`, `cancellation_notice_hours`, `auto_confirm`, `payment_required`, `default_currency`.
- **`clinic_widgets`**: Chatbot widget settings.
  - `id` (UUID PK), `clinic_id` (FK Unique), `widget_key` (Unique index), `assistant_name`, `welcome_message`, `theme_color`, `position`, `is_active`, `allowed_domains`.
- **`clinic_integrations`**: Scheduling provider adapter configuration.
  - `id` (UUID PK), `clinic_id` (FK), `provider` (`MEDISLOT`, `GOOGLE_CALENDAR`, `MOCK_CLINIC_REST`), `status` (`CONNECTED`, `NOT_CONFIGURED`, `ERROR`), `config_data` (JSON).
- **`clinic_onboarding_progress`**: 8-step wizard progress.
  - `id` (UUID PK), `clinic_id` (FK Unique), `current_step`, `completed_steps` (JSON Array), `is_completed`.

---

## 3. Doctors, Services & Schedules
- **`doctors`**: Healthcare practitioners.
  - `id` (UUID PK), `clinic_id` (FK), `full_name`, `specialization`, `qualification`, `experience_years`, `biography`, `is_active`.
- **`services`**: Consultation offerings.
  - `id` (UUID PK), `clinic_id` (FK), `name`, `description`, `fee`, `duration_minutes`, `is_active`.
- **`doctor_services`**: Junction linking doctors to services they provide.
  - `id` (UUID PK), `clinic_id` (FK), `doctor_id` (FK), `service_id` (FK).
- **`doctor_schedules`**: Weekly recurring shifts.
  - `id` (UUID PK), `clinic_id` (FK), `doctor_id` (FK), `day_of_week` (0=Mon..6=Sun), `start_time`, `end_time`, `is_active`.
- **`schedule_breaks`**: Recurring daily breaks.
  - `id` (UUID PK), `schedule_id` (FK), `start_time`, `end_time`, `description`.
- **`clinic_holidays`**: Clinic-wide closure dates.
  - `id` (UUID PK), `clinic_id` (FK), `holiday_date`, `name`.
- **`doctor_time_off`**: Planned leaves and conferences.
  - `id` (UUID PK), `clinic_id` (FK), `doctor_id` (FK), `start_date`, `end_date`, `reason`.

---

## 4. Patients & Chatbot Sessions
- **`patients`**: Clinic-scoped patient records.
  - `id` (UUID PK), `clinic_id` (FK), `full_name`, `phone` (Indexed), `email`.
- **`patient_verifications`**: Phone OTP logs.
  - `id` (UUID PK), `clinic_id` (FK), `phone`, `code_hash`, `expires_at`, `verified_at`, `attempts_count`.
- **`chat_sessions`**: Conversational session state.
  - `id` (UUID PK), `clinic_id` (FK), `session_token` (Unique), `booking_state`, `selected_service_id`, `selected_doctor_id`, `active_hold_id`, `confirmed_appointment_id`, `expires_at`.
- **`chat_messages`**: Chat history.
  - `id` (UUID PK), `session_id` (FK), `role` (`user`, `assistant`), `content`, `tool_calls` (JSON), `tool_results` (JSON).

---

## 5. Appointments & Payments
- **`slot_holds`**: 5-minute atomic holds.
  - `id` (UUID PK), `clinic_id` (FK), `doctor_id` (FK), `service_id` (FK), `slot_start` (UTC), `slot_end` (UTC), `status` (`HELD`, `CONFIRMED`, `EXPIRED`, `RELEASED`), `expires_at` (UTC).
- **`appointments`**: Confirmed bookings.
  - `id` (UUID PK), `clinic_id` (FK), `reference_number` (Unique), `patient_id` (FK), `doctor_id` (FK), `service_id` (FK), `start_time` (UTC), `end_time` (UTC), `status`, `service_name_snapshot`, `service_fee_snapshot`, `service_duration_snapshot`, `cancellation_reason`.
- **`appointment_status_history`**: Audit trail of status transitions.
- **`payments`**: Razorpay transaction records.
- **`notification_logs`**: Outbound confirmation SMS/email delivery logs.
- **`audit_logs`**: Tenant administrative action logs.
