"""Turn a completed questionnaire into a real patient record (Phase 2, Approach Y).

A self-registered user is a BASE account with no patient record. When they finish the
questionnaire we create a patient seeded from their answers, leave them unassigned (an admin
assigns a doctor later), and mark the record non-synthetic. The field vocabulary matches what
``risk_context.answers_from_record`` expects, so the new patient scores the same way a seeded
one does.
"""

from __future__ import annotations

from typing import Any
from uuid import uuid4

from .data.models import Patient
from .risk_context import LAST_BAND
from .users import User

DEFAULT_SMOKING = "never"
DEFAULT_GEN_HEALTH = 3  # middle of the 1 (excellent) .. 5 (poor) scale


def age_for_band(band: int) -> int:
    """A representative age (band midpoint) that maps back to the same BRFSS band."""
    if band <= 1:
        return 21  # 18-24
    if band >= LAST_BAND:
        return 80  # 80 or older
    return 27 + (band - 2) * 5  # 25-29 -> 27, 30-34 -> 32, ...


def new_patient_id() -> str:
    return f"pt-{uuid4().hex[:12]}"


def patient_from_answers(user: User, answers: dict[str, Any]) -> Patient:
    """Build an unassigned, non-synthetic patient from a user and their questionnaire answers."""
    return Patient(
        id=new_patient_id(),
        name=user.display_name,
        age=age_for_band(int(answers["age_band"])),
        sex=str(answers["sex"]),
        bmi=float(answers["bmi"]),
        smoking_status=answers.get("smoker") or DEFAULT_SMOKING,
        physically_active=bool(answers.get("phys_active") or False),
        general_health=int(answers.get("gen_health") or DEFAULT_GEN_HEALTH),
        conditions=(),
        assigned_doctor="",
        medications=(),
        observations=(),
        is_synthetic=False,
    )
