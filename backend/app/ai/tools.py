"""
Gemini function-calling tool declarations for MediSlot.
Uses standard JSON Schema format compatible with Google GenAI SDK.
"""

TOOL_DEFINITIONS = [
    {
        "name": "get_clinic_info",
        "description": "Get general information about this clinic including name, specialty, address, and overview.",
        "parameters": {
            "type": "OBJECT",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "get_clinic_hours",
        "description": "Get clinic operational working hours and days.",
        "parameters": {
            "type": "OBJECT",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "get_clinic_contact",
        "description": "Get clinic phone number, email, address, and website.",
        "parameters": {
            "type": "OBJECT",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "search_doctors",
        "description": "Search or list active doctors in the clinic by name, specialty, or treatment.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "query": {
                    "type": "STRING",
                    "description": "Optional search term (doctor name or specialization e.g. 'dental', 'cardiologist')"
                }
            },
            "required": []
        }
    },
    {
        "name": "get_doctor_details",
        "description": "Get detailed information about a specific doctor by ID.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "doctor_id": {
                    "type": "STRING",
                    "description": "The unique doctor ID"
                }
            },
            "required": ["doctor_id"]
        }
    },
    {
        "name": "get_services",
        "description": "Get all available medical/dental consultation services, fees, and durations for this clinic.",
        "parameters": {
            "type": "OBJECT",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "get_doctor_services",
        "description": "Get list of services provided by a specific doctor.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "doctor_id": {
                    "type": "STRING",
                    "description": "The doctor ID"
                }
            },
            "required": ["doctor_id"]
        }
    },
    {
        "name": "get_available_slots",
        "description": "Retrieve actual real-time available appointment slots on a given date (YYYY-MM-DD).",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "target_date": {
                    "type": "STRING",
                    "description": "Date in YYYY-MM-DD format (e.g. '2026-11-26' or tomorrow)"
                },
                "doctor_id": {
                    "type": "STRING",
                    "description": "Optional specific doctor ID"
                },
                "service_id": {
                    "type": "STRING",
                    "description": "Optional specific service ID"
                }
            },
            "required": ["target_date"]
        }
    },
    {
        "name": "hold_slot",
        "description": "Reserve and place a 5-minute temporary hold on a specific appointment slot for the patient. You can pass the time string (e.g. '09:00 AM') or ISO start time.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "slot_start": {
                    "type": "STRING",
                    "description": "Slot start time (e.g. '09:00 AM' or ISO format '2026-11-26T09:00:00Z')"
                },
                "doctor_id": {
                    "type": "STRING",
                    "description": "Optional doctor ID"
                },
                "service_id": {
                    "type": "STRING",
                    "description": "Optional service ID"
                }
            },
            "required": ["slot_start"]
        }
    },
    {
        "name": "release_slot",
        "description": "Release a previously held slot if the patient decides on a different time.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "hold_id": {
                    "type": "STRING",
                    "description": "Hold ID to release"
                }
            },
            "required": ["hold_id"]
        }
    },
    {
        "name": "request_patient_otp",
        "description": "Send a phone verification OTP code to verify the patient's identity.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "phone": {
                    "type": "STRING",
                    "description": "Patient phone number"
                }
            },
            "required": ["phone"]
        }
    },
    {
        "name": "verify_patient_otp",
        "description": "Verify the OTP code provided by the patient.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "phone": {
                    "type": "STRING",
                    "description": "Patient phone number"
                },
                "code": {
                    "type": "STRING",
                    "description": "6-digit OTP code"
                }
            },
            "required": ["phone", "code"]
        }
    },
    {
        "name": "create_payment_order",
        "description": "Create a Razorpay payment order for the held appointment slot to collect the consultation fee before booking confirmation.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "hold_id": {
                    "type": "STRING",
                    "description": "The active slot hold ID"
                }
            },
            "required": ["hold_id"]
        }
    },
    {
        "name": "find_or_create_patient",
        "description": "Lookup existing patient profile or create new patient record before booking confirmation.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "name": {
                    "type": "STRING",
                    "description": "Patient full name"
                },
                "phone": {
                    "type": "STRING",
                    "description": "Patient phone number"
                },
                "email": {
                    "type": "STRING",
                    "description": "Optional patient email address"
                }
            },
            "required": ["name", "phone"]
        }
    },
    {
        "name": "confirm_booking",
        "description": "Confirm the final appointment booking once slot is held and patient is verified.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "hold_id": {
                    "type": "STRING",
                    "description": "The active slot hold ID"
                },
                "patient_name": {
                    "type": "STRING",
                    "description": "Patient full name"
                },
                "patient_phone": {
                    "type": "STRING",
                    "description": "Patient phone number"
                },
                "patient_email": {
                    "type": "STRING",
                    "description": "Optional patient email"
                },
                "notes": {
                    "type": "STRING",
                    "description": "Optional notes or chief medical complaints"
                }
            },
            "required": ["hold_id", "patient_name", "patient_phone"]
        }
    },
    {
        "name": "get_patient_appointments",
        "description": "Retrieve existing appointments for a patient using their phone number.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "phone": {
                    "type": "STRING",
                    "description": "Patient phone number"
                }
            },
            "required": ["phone"]
        }
    },
    {
        "name": "cancel_booking",
        "description": "Cancel an existing appointment using its reference number.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "reference_number": {
                    "type": "STRING",
                    "description": "Appointment reference number (e.g. ABCD-2026-X8K9)"
                },
                "reason": {
                    "type": "STRING",
                    "description": "Reason for cancellation"
                }
            },
            "required": ["reference_number", "reason"]
        }
    },
    {
        "name": "reschedule_booking",
        "description": "Reschedule an existing appointment to a new available time.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "reference_number": {
                    "type": "STRING",
                    "description": "Appointment reference number"
                },
                "new_slot_start": {
                    "type": "STRING",
                    "description": "New slot start time in ISO format"
                }
            },
            "required": ["reference_number", "new_slot_start"]
        }
    }
]
