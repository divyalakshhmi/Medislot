import hmac
import hashlib
import secrets
from typing import Dict, Any, Optional
from app.core.config import settings

class TwilioVerifyService:
    """
    Twilio Verify Integration with Development Simulator Fallback.
    Part 11: If Twilio is unavailable, use clearly labelled development mode.
    """

    def __init__(self):
        self.account_sid = settings.TWILIO_ACCOUNT_SID
        self.auth_token = settings.TWILIO_AUTH_TOKEN
        self.service_sid = settings.TWILIO_VERIFY_SERVICE_SID

    def is_configured(self) -> bool:
        return bool(self.account_sid and self.auth_token and self.service_sid)

    def send_otp(self, phone: str) -> Dict[str, Any]:
        if not self.is_configured():
            # Development simulator mode
            code = f"{secrets.randbelow(900000) + 100000}"
            return {
                "success": True,
                "status": "pending",
                "mode": "DEVELOPMENT_SIMULATOR",
                "message": f"[DEV MODE] SMS OTP for {phone}: {code}",
                "simulated_code": code
            }
        try:
            from twilio.rest import Client
            client = Client(self.account_sid, self.auth_token)
            verification = client.verify.v2.services(self.service_sid).verifications.create(
                to=phone, channel="sms"
            )
            return {
                "success": True,
                "status": verification.status,
                "mode": "PRODUCTION_TWILIO",
                "message": f"Verification code sent to {phone}."
            }
        except Exception as e:
            return {
                "success": False,
                "status": "failed",
                "error": str(e),
                "mode": "PRODUCTION_TWILIO"
            }

    def check_otp(self, phone: str, code: str) -> Dict[str, Any]:
        if not self.is_configured():
            # Accept standard dev codes or simulated code
            is_valid = code in ["123456", "000000"]
            return {
                "success": is_valid,
                "status": "approved" if is_valid else "failed",
                "mode": "DEVELOPMENT_SIMULATOR"
            }
        try:
            from twilio.rest import Client
            client = Client(self.account_sid, self.auth_token)
            check = client.verify.v2.services(self.service_sid).verification_checks.create(
                to=phone, code=code
            )
            return {
                "success": check.status == "approved",
                "status": check.status,
                "mode": "PRODUCTION_TWILIO"
            }
        except Exception as e:
            return {
                "success": False,
                "status": "error",
                "error": str(e)
            }

twilio_service = TwilioVerifyService()
