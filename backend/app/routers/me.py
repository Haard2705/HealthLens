"""Self-service: a patient reads only their own record; any user keeps their own questionnaire."""

from __future__ import annotations

from dataclasses import replace
from typing import Annotated, Any

from fastapi import APIRouter, Depends, File, Response, UploadFile

from .. import audit, ehr, risk_context
from ..access import Access, requires
from ..errors import patient_not_found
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


@router.post("/ehr", status_code=201)
async def upload_my_ehr(
    access: PatientAccess, file: Annotated[UploadFile, File()]
) -> dict[str, Any]:
    """Store a PDF on the caller's record. Validated as a PDF and capped at 10 MB."""
    patient = access.own_patient("patient.ehr.upload")
    data = await file.read()
    ehr.validate_pdf(file.content_type, data)
    doc = access.state.ehr.add(
        patient.id, file.filename or "document.pdf", ehr.PDF_CONTENT_TYPE, data
    )
    access.record("patient.ehr.upload", audit.ALLOWED, "ehr", doc.id, patient.id)
    return doc.as_dict()


@router.get("/ehr")
def list_my_ehr(access: PatientAccess) -> dict[str, Any]:
    patient = access.own_patient("patient.ehr.list")
    return {"items": [d.as_dict() for d in access.state.ehr.list_for(patient.id)]}


@router.delete("/ehr/{doc_id}", status_code=204)
def delete_my_ehr(doc_id: str, access: PatientAccess) -> Response:
    """Delete one of the caller's own documents. A doc the caller does not own is a 404."""
    patient = access.own_patient("patient.ehr.delete")
    if not access.state.ehr.delete(doc_id, patient.id):
        access.record("patient.ehr.delete", audit.NOT_FOUND, "ehr", doc_id, patient.id)
        raise patient_not_found()
    access.record("patient.ehr.delete", audit.ALLOWED, "ehr", doc_id, patient.id)
    return Response(status_code=204)


@router.get("/ehr/{doc_id}/file")
def my_ehr_file(doc_id: str, access: PatientAccess) -> Response:
    """Stream a document's bytes for inline preview. A doc the caller does not own is a 404."""
    patient = access.own_patient("patient.ehr.read")
    found = access.state.ehr.file(doc_id)
    if found is None or found.patient_id != patient.id:
        outcome = audit.NOT_FOUND if found is None else audit.DENIED
        access.record("patient.ehr.read", outcome, "ehr", doc_id, patient.id)
        raise patient_not_found()
    access.record("patient.ehr.read", audit.ALLOWED, "ehr", doc_id, patient.id)
    headers = {"Content-Disposition": f'inline; filename="{found.filename}"'}
    return Response(content=found.data, media_type=found.content_type, headers=headers)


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
