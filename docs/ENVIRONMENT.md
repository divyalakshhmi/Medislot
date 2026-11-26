# MediSlot Environment Configuration Guide

This document details every environment variable used in MediSlot, explaining:
1. **Which internal variables were pre-configured for you** (database, cryptographic keys, URLs).
2. **Which third-party integration variables you can fill in**, how they are used, and where to obtain them.

---

## 1. Automatically Pre-Configured Internal Variables

You **do not** need to change these for local development. MediSlot has already generated secure random keys and wired PostgreSQL.

| Variable | Current Default | Purpose |
|---|---|---|
| `ENVIRONMENT` | `development` | Application runtime environment (`development` / `production`). |
| `DEBUG` | `true` | Enables verbose FastAPI logging and OpenAPI documentation. |
| `APP_NAME` | `MediSlot` | Name of the platform. |
| `BACKEND_URL` | `http://localhost:8000` | Backend API URL. |
| `FRONTEND_URL` | `http://localhost:5173` | React frontend application URL. |
| `WIDGET_URL` | `http://localhost:5174` | Standalone widget origin URL. |
| `ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:5174,...` | CORS allowed origins. |
| `DATABASE_URL` | `postgresql+psycopg://medislot:medislot_secret_pwd@localhost:5432/medislot` | PostgreSQL 16 database connection string. |
| `JWT_SECRET_KEY` | *(Auto-generated 64-char hex)* | Signs clinic administrator and platform admin JWT access tokens. |
| `JWT_REFRESH_SECRET_KEY` | *(Auto-generated 64-char hex)* | Signs long-lived JWT refresh tokens. |
| `SESSION_SECRET_KEY` | *(Auto-generated 64-char hex)* | Session token cryptographic salt. |
| `ENCRYPTION_KEY` | *(Auto-generated 64-char hex)* | Used to encrypt integration credentials in the database. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | JWT access token lifetime (1 hour). |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh token lifetime (7 days). |
| `DEVELOPMENT_VERIFICATION_MODE` | `true` | When `true`, patient phone OTP and admin email codes work via simulator mode. |
| `DEVELOPMENT_PAYMENT_MODE` | `true` | When `true`, Razorpay payments run in verified simulation mode if live keys are omitted. |

---

## 2. External Integration Placeholders (To Fill In Manually)

The core application starts and runs cleanly even if all of these are blank.
When blank, integrations report **NOT CONFIGURED** and simulate delivery honestly without crashing.

### A. Google Gemini AI (`google-genai`)
Used by the conversational booking assistant to understand natural language intent and execute allowlisted backend tools.

* `GEMINI_API_KEY`: Your Google AI Studio API key.
  - **Where to find it**: Visit [Google AI Studio](https://aistudio.google.com/) → Click **Get API key** → Create API key in new or existing Google Cloud project.
* `GEMINI_MODEL`: Model identifier (defaults to `gemini-2.5-flash`).

---

### B. Google Calendar OAuth 2.0
Used by clinics choosing the Google Calendar adapter (e.g. ABC Dental Clinic) to synchronize appointments to private doctor calendars.

* `GOOGLE_CLIENT_ID`: OAuth 2.0 Web Client ID.
* `GOOGLE_CLIENT_SECRET`: OAuth 2.0 Web Client Secret.
* `GOOGLE_REDIRECT_URI`: `http://localhost:8000/api/v1/clinic/integrations/google/callback`
  - **Where to find it**:
    1. Go to [Google Cloud Console](https://console.cloud.google.com/).
    2. Create a project and enable the **Google Calendar API**.
    3. Go to **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth Client ID**.
    4. Application type: **Web application**.
    5. Add Authorized Redirect URI: `http://localhost:8000/api/v1/clinic/integrations/google/callback`.

---

### C. Twilio Verify (Phone OTP)
Used to send and verify real SMS one-time passwords for patient verification.

* `TWILIO_ACCOUNT_SID`: Twilio Account Identifier (starts with `AC...`).
* `TWILIO_AUTH_TOKEN`: Twilio Auth Token from your console.
* `TWILIO_VERIFY_SERVICE_SID`: Twilio Verify Service SID (starts with `VA...`).
  - **Where to find it**:
    1. Sign in to the [Twilio Console](https://console.twilio.com/).
    2. Account SID and Auth Token are on the main dashboard.
    3. Go to **Explore Products** → **Verify** → **Services** → **Create Service** (friendly name: `MediSlot`). Copy the Service SID (`VA...`).

---

### D. Razorpay (Online Payments)
Used for clinics that enforce advance payment before confirming consultations.

* `RAZORPAY_KEY_ID`: Razorpay Test Key ID (starts with `rzp_test_...`).
* `RAZORPAY_KEY_SECRET`: Razorpay Key Secret.
* `RAZORPAY_WEBHOOK_SECRET`: Secret used to verify incoming Razorpay webhook signatures.
  - **Where to find it**:
    1. Sign in to the [Razorpay Dashboard](https://dashboard.razorpay.com/).
    2. Switch toggle to **Test Mode**.
    3. Go to **Account & Settings** → **API Keys** → **Generate Test Key**.
    4. For webhooks: Go to **Account & Settings** → **Webhooks** → Add webhook URL `http://your-domain/api/v1/public/payments/webhook` and create a secret.

---

### E. Email Provider (Optional)
Used for transactional confirmation emails.

* `EMAIL_PROVIDER_API_KEY`: SendGrid, Resend, or Postmark API key.
* `EMAIL_FROM_ADDRESS`: Verified sender email (e.g. `noreply@yourclinic.com`).

---

### F. Object Storage (Optional)
Used for doctor profile pictures and clinic logos.

* `STORAGE_PROVIDER`: `local` (default) or `s3`.
* `STORAGE_ACCESS_KEY`: AWS/Cloudflare R2 access key.
* `STORAGE_SECRET_KEY`: AWS/Cloudflare R2 secret key.
* `STORAGE_BUCKET`: Storage bucket name.
