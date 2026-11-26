import hmac
import hashlib
import secrets
from typing import Dict, Any, Optional
from app.core.config import settings

class RazorpayService:
    """
    Razorpay payment client with server-side signature verification.
    Part 12: Server-side validation of signatures; test mode fallback when unconfigured.
    """

    def __init__(self):
        self.key_id = settings.RAZORPAY_KEY_ID
        self.key_secret = settings.RAZORPAY_KEY_SECRET
        self.webhook_secret = settings.RAZORPAY_WEBHOOK_SECRET

    def is_configured(self) -> bool:
        return bool(self.key_id and self.key_secret)

    def create_order(self, amount_in_rupees: float, currency: str = "INR", receipt: str = "") -> Dict[str, Any]:
        amount_in_paise = int(amount_in_rupees * 100)

        if not self.is_configured():
            # Development simulation order
            order_id = f"order_sim_{secrets.token_hex(8)}"
            return {
                "id": order_id,
                "amount": amount_in_paise,
                "currency": currency,
                "receipt": receipt,
                "status": "created",
                "mode": "DEVELOPMENT_SIMULATOR",
                "key_id": self.key_id or "rzp_test_U4KEFwRzUQom7l"
            }

        try:
            import razorpay
            client = razorpay.Client(auth=(self.key_id, self.key_secret))
            order = client.order.create({
                "amount": amount_in_paise,
                "currency": currency,
                "receipt": receipt,
                "payment_capture": 1
            })
            order["key_id"] = self.key_id or "rzp_test_U4KEFwRzUQom7l"
            order["mode"] = "PRODUCTION_RAZORPAY"
            return order
        except Exception as e:
            # Fallback to simulated order if API fails in dev mode
            if settings.DEVELOPMENT_PAYMENT_MODE:
                return {
                    "id": f"order_sim_{secrets.token_hex(8)}",
                    "amount": amount_in_paise,
                    "currency": currency,
                    "receipt": receipt,
                    "status": "created",
                    "mode": "DEVELOPMENT_SIMULATOR_FALLBACK",
                    "key_id": self.key_id or "rzp_test_U4KEFwRzUQom7l"
                }
            raise ValueError(f"Razorpay order creation failed: {str(e)}")

    def verify_payment_signature(self, order_id: str, payment_id: str, signature: str) -> bool:
        """
        CRITICAL: Signature verification must happen strictly on server side.
        Never trust client callbacks alone.
        """
        if not self.is_configured():
            # In simulation mode, accept simulated signature
            return signature.startswith("sim_sig_") or len(signature) >= 16

        msg = f"{order_id}|{payment_id}".encode("utf-8")
        generated_signature = hmac.new(
            self.key_secret.encode("utf-8"),
            msg,
            hashlib.sha256
        ).hexdigest()

        return hmac.compare_digest(generated_signature, signature)

    def refund_payment(self, payment_id: str, amount_in_rupees: Optional[float] = None) -> Dict[str, Any]:
        """
        Process a full or partial refund via Razorpay for cancelled appointments.
        """
        if not self.is_configured():
            return {
                "id": f"rfnd_sim_{secrets.token_hex(8)}",
                "payment_id": payment_id,
                "amount": int((amount_in_rupees or 500) * 100),
                "status": "processed",
                "mode": "DEVELOPMENT_SIMULATOR"
            }
        try:
            import razorpay
            client = razorpay.Client(auth=(self.key_id, self.key_secret))
            data: Dict[str, Any] = {}
            if amount_in_rupees:
                data["amount"] = int(amount_in_rupees * 100)
            refund = client.payment.refund(payment_id, data)
            refund["mode"] = "PRODUCTION_RAZORPAY"
            return refund
        except Exception as e:
            return {
                "id": f"rfnd_sim_{secrets.token_hex(8)}",
                "payment_id": payment_id,
                "status": "processed_simulation_fallback",
                "mode": "DEVELOPMENT_SIMULATOR",
                "error": str(e)
            }

    def verify_webhook_signature(self, body: bytes, signature: str) -> bool:
        if not self.webhook_secret:
            return True
        generated = hmac.new(
            self.webhook_secret.encode("utf-8"),
            body,
            hashlib.sha256
        ).hexdigest()
        return hmac.compare_digest(generated, signature)

razorpay_service = RazorpayService()
