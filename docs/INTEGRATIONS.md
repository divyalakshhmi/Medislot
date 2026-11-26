# MediSlot Integrations Guide

MediSlot features a modular, pluggable integration architecture that connects external calendars, SMS/OTP gateways, payment processors, and existing electronic health record (EHR) systems.

---

## 1. Core Integration Architecture

### Pluggable Scheduling Adapters
MediSlot isolates appointment scheduling through an abstract adapter interface (`backend/app/adapters/base.py`):

```python
class SchedulingAdapter(ABC):
    @abstractmethod
    async def get_available_slots(self, clinic_id, service_id, date, doctor_id=None): ...
    
    @abstractmethod
    async def hold_slot(self, clinic_id, doctor_id, start_time, end_time, ...): ...
    
    @abstractmethod
    async def confirm_booking(self, clinic_id, hold_token, patient_data, ...): ...
    
    @abstractmethod
    async def cancel_booking(self, clinic_id, booking_reference, reason): ...
```

Three implementations are provided:
1. **MediSlot PostgreSQL DB Adapter** (`backend/app/adapters/medislot_db.py`): Default high-performance relational engine with atomic slot holds and transactional row-level locking.
2. **Google Calendar Adapter** (`backend/app/adapters/google_calendar.py`): Direct synchronization with Google Calendar primary or secondary calendars.
3. **Mock Clinic REST API Adapter** (`backend/app/adapters/mock_clinic_api.py`): Adapter representing third-party hospital management software (XYZ Medical Clinic).

### Graceful Degradation Philosophy
If external integration credentials are not configured:
- The system **never crashes**.
- The integration status is reported as `NOT_CONFIGURED` in the Admin Portal.
- Fallback paths (such as the Development Simulator for SMS OTP) activate automatically.
- Core booking flows continue operating seamlessly using internal storage.

---

## 2. Google Calendar Integration

### Overview
Synchronizes appointments bidirectionally with Google Calendar. When a patient books an appointment in MediSlot, an event is created in the doctor's Google Calendar with patient details, conference/location data, and reminders.

### OAuth 2.0 Credentials
- **Authorized Redirect URI**: `http://localhost:8000/api/v1/integrations/google/callback`
- **Required OAuth Scopes**:
  - `https://www.googleapis.com/auth/calendar`
  - `https://www.googleapis.com/auth/calendar.events`

### How It Works
1. **Connection**: Clinic Admin clicks **Connect Google Calendar** in the Clinic Portal (`/integrations`).
2. **Authorization**: User is redirected to Google's consent screen.
3. **Token Storage**: Access and Refresh tokens are encrypted and stored in `clinic_integrations`.
4. **Event Lifecycle**:
   - `Event Created`: MediSlot creates a calendar event with summary `[MediSlot] {Service Name} - {Patient Name}`.
   - `Event Cancelled`: MediSlot deletes the event or marks it cancelled.

---

## 3. Phone OTP Verification (Twilio Verify)

### Overview
To prevent spam bookings and verify patient contact info, MediSlot sends a 6-digit one-time password (OTP) via SMS prior to booking confirmation.

### Configuration
```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_VERIFY_SERVICE_SID=VAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Development Simulator Mode
When running in local development or evaluation mode without active Twilio credentials:
```env
DEV_MODE_SIMULATE_TWILIO=true
```
- In simulator mode, the OTP is automatically accepted with `123456`.
- The verification code is printed to backend terminal logs for instant verification without sending actual SMS.

---

## 4. Razorpay Payment Gateway

### Overview
MediSlot supports optional booking deposits or upfront consultation payments via Razorpay.

### Workflow
1. **Order Creation**: When booking a paid service, MediSlot initiates an order via Razorpay Orders API (`amount` in smallest currency unit, e.g., paise/cents).
2. **Client Checkout**: Frontend launches the Razorpay Checkout modal with `order_id`.
3. **Cryptographic Signature Verification**:
   The frontend returns `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`. MediSlot verifies the signature server-side using HMAC-SHA256:
   ```python
   generated_signature = hmac.new(
       key=razorpay_key_secret.encode(),
       msg=f"{razorpay_order_id}|{razorpay_payment_id}".encode(),
       digestmod=hashlib.sha256
   ).hexdigest()
   
   if not hmac.compare_digest(generated_signature, razorpay_signature):
       raise HTTPException(status_code=400, detail="Invalid payment signature")
   ```
4. **Webhook Processing**: MediSlot handles webhook events (`payment.captured`, `payment.failed`, `refund.processed`) to maintain financial audit trails.

---

## 5. Mock Clinic External REST API (`XYZ Medical Clinic`)

### Overview
Demonstrates MediSlot's ability to act as an AI conversational booking overlay for existing enterprise healthcare systems with external REST APIs.

### Mock API Protocol
The mock adapter communicates over standard JSON REST:
- `GET /api/v1/external-clinic/doctors`
- `GET /api/v1/external-clinic/availability?doctor_id={id}&date={date}`
- `POST /api/v1/external-clinic/appointments`
- `DELETE /api/v1/external-clinic/appointments/{reference}`

The seeded clinic `XYZ Medical Clinic` is configured to use the Mock REST API adapter out of the box.
