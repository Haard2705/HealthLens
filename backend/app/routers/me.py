"""Self-service: a patient reads only their own record; any user keeps their own questionnaire."""

from __future__ import annotations

from dataclasses import replace
from typing import Annotated, Any

from fastapi import APIRouter, Depends

from .. import audit, risk_context
from ..access import Access, requires
from ..promotion import patient_from_answers
from ..questionnaire import QuestionnaireAnswers, SavedQuestionnaire
from ..schemas import MedicationOut, ObservationIn, ObservationOut, PatientRecord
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


@router.post("/observations", status_code=201)
def log_my_observation(
    body: ObservationIn, access: PatientAccess
) -> dict[str, list[ObservationOut]]:
    """Append a reading to the caller's record and return the full, updated list."""
    patient = access.own_patient("patient.observations.add")
    updated = access.state.repo.add_observation(patient.id, body.to_observation())
    return {"items": [ObservationOut.of(o) for o in updated.observations]}


@router.get("/risks")
def my_risks(access: PatientAccess) -> dict[str, Any]:
    """The caller scored across every prediction-enabled condition (gate-blocked ones omitted)."""
    patient = access.own_patient("patient.risks")
    state = access.state
    items = risk_context.score_patient(
        state.models, state.registry, state.settings.models_path, patient
    )
    return {"items": items}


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
    """Save the caller's answers, and on first save promote them to a real patient record.

    A user with no linked record becomes a PATIENT with a new, unassigned record seeded from
    their answers (Approach Y). Re-saving later only updates the answers.
    """
    assert access.user is not None
    answers = body.model_dump(exclude_none=True)
    saved = access.state.questionnaire.save(access.user.id, answers)
    if access.user.patient_id is None:
        patient = access.state.repo.create(patient_from_answers(access.user, answers))
        access.state.users.add(replace(access.user, role=Role.PATIENT, patient_id=patient.id))
        access.record("patient.promote", audit.ALLOWED, "patient", patient.id, patient.id)
    return _questionnaire_out(saved)
