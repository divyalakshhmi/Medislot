from typing import Dict, Any, Optional
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.notification import NotificationLog
from app.integrations.fast2sms_client import fast2sms_service
import logging

logger = logging.getLogger(__name__)

class NotificationService:
    """
    Notification abstraction using Fast2SMS for booking confirmation,
    reminders, reschedules, and cancellations.
    """

    @staticmethod
    def send_confirmation(
        db: Session,
        clinic_id: str,
        recipient: str,
        patient_name: str,
        reference_number: str,
        doctor_name: str,
        service_name: str,
        slot_time: datetime
    ) -> NotificationLog:
        time_str = slot_time.strftime("%A, %b %d at %I:%M %p")
        message = (
            f"MediSlot: Dear {patient_name}, your appointment with {doctor_name} "
            f"for {service_name} is CONFIRMED for {time_str}. "
            f"Booking Ref: {reference_number}. Thank you!"
        )

        sms_res = fast2sms_service.send_sms(recipient, message)
        status_label = "SENT" if sms_res.get("success") else "SIMULATED"

        payload = {
            "patient_name": patient_name,
            "reference_number": reference_number,
            "doctor_name": doctor_name,
            "service_name": service_name,
            "slot_time": slot_time.isoformat(),
            "message": message,
            "provider": sms_res.get("mode", "FAST2SMS")
        }

        notif = NotificationLog(
            clinic_id=clinic_id,
            recipient=recipient,
            notification_type="SMS",
            template="BOOKING_CONFIRMATION",
            payload=payload,
            status=status_label
        )
        db.add(notif)
        db.commit()
        return notif

    @staticmethod
    def send_reschedule(
        db: Session,
        clinic_id: str,
        recipient: str,
        patient_name: str,
        reference_number: str,
        doctor_name: str,
        new_slot_time: datetime
    ) -> NotificationLog:
        time_str = new_slot_time.strftime("%A, %b %d at %I:%M %p")
        message = (
            f"MediSlot: Dear {patient_name}, your appointment with {doctor_name} "
            f"has been RESCHEDULED to {time_str}. "
            f"Booking Ref: {reference_number}."
        )

        sms_res = fast2sms_service.send_sms(recipient, message)
        status_label = "SENT" if sms_res.get("success") else "SIMULATED"

        payload = {
            "patient_name": patient_name,
            "reference_number": reference_number,
            "doctor_name": doctor_name,
            "new_slot_time": new_slot_time.isoformat(),
            "message": message,
            "provider": sms_res.get("mode", "FAST2SMS")
        }

        notif = NotificationLog(
            clinic_id=clinic_id,
            recipient=recipient,
            notification_type="SMS",
            template="BOOKING_RESCHEDULE",
            payload=payload,
            status=status_label
        )
        db.add(notif)
        db.commit()
        return notif

    @staticmethod
    def send_cancellation(
        db: Session,
        clinic_id: str,
        recipient: str,
        reference_number: str,
        reason: str
    ) -> NotificationLog:
        message = (
            f"MediSlot: Your appointment (Ref: {reference_number}) "
            f"has been CANCELLED. Reason: {reason}. Refund (if applicable) has been initiated."
        )

        sms_res = fast2sms_service.send_sms(recipient, message)
        status_label = "SENT" if sms_res.get("success") else "SIMULATED"

        notif = NotificationLog(
            clinic_id=clinic_id,
            recipient=recipient,
            notification_type="SMS",
            template="BOOKING_CANCELLATION",
            payload={
                "reference_number": reference_number,
                "reason": reason,
                "message": message,
                "provider": sms_res.get("mode", "FAST2SMS")
            },
            status=status_label
        )
        db.add(notif)
        db.commit()
        return notif

notification_service = NotificationService()
