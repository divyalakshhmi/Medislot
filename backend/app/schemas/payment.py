from typing import Optional
from pydantic import BaseModel

class CreatePaymentOrderRequest(BaseModel):
    slot_hold_id: str

class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    slot_hold_id: str
