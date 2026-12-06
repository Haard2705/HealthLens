"""Self-service: a patient reads only their own record; any user keeps their own questionnaire."""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Depends

from ..access import Access, requires
from ..questionnaire import QuestionnaireAnswers, SavedQuestionnaire
from ..schemas import MedicationOut, ObservationOut, PatientRecord
from ..users import Role

router = APIRouter(prefix="/me", tags=["me"])

PatientAccess = Annotated[Access, Depends(requires(Role.PATIENT))]
AnyUser = Annotated[Access, Depends(requires())]
SaveQuestionnaire = Annotated[
    Access, Depends(requires(action="questionnaire.save", resource_type="questionnaire"))
]


@router.get("/record", response_model=PatientRecord)
def my_record(access: PatientAccess) -> PatientRecord:
    return PatientRecord.of(access.own_patient("patient.read"))


@router.get("/medications")
def my_medications(access: PatientAccess) -> dict[str, list[MedicationOut]]:
    patient = access.own_patient("patient.medications")
    return {"items": [MedicationOut.of(m) for m in patient.medications]}


@router.get("/observations")
def my_observations(access: PatientAccess) -> dict[str, list[ObservationOut]]:
    patient = access.own_patient("patient.observations")
    return {"items": [ObservationOut.of(o) for o in patient.observations]}


def _questionnaire_out(saved: SavedQuestionnaire | None) -> dict[str, Any]:
    if saved is None:
        return {"answers": None, "saved_at": None}
    return {"answers": saved.answers, "saved_at": saved.saved_at.isoformat()}


@router.get("/questionnaire")
def my_questionnaire(access: AnyUser) -> dict[str, Any]:
    """The caller's own saved answers, or nulls when they have not answered yet."""
    assert access.user is not None  # requires() only lets signed-in users through
    return _questionnaire_out(access.state.questionnaire.get(access.user.id))


@router.post("/questionnaire")
def save_my_questionnaire(body: QuestionnaireAnswers, access: SaveQuestionnaire) -> dict[str, Any]:
    """Save (or replace) the caller's answers. Skipped questions are simply not stored."""
    assert access.user is not None
    saved = access.state.questionnaire.save(access.user.id, body.model_dump(exclude_none=True))
    return _questionnaire_out(saved)
