"""Runtime write-path on the patient repository (create, add observation, set doctor)."""

from __future__ import annotations

from backend.app.data.models import Observation, Patient
from backend.app.data.repository import SyntheticRepository


def _patient(patient_id: str = "pt-test-1", doctor: str = "") -> Patient:
    return Patient(
        id=patient_id,
        name="Test Person",
        age=42,
        sex="female",
        bmi=27.5,
        smoking_status="never",
        physically_active=True,
        general_health=2,
        conditions=(),
        assigned_doctor=doctor,
        medications=(),
        observations=(),
        is_synthetic=False,
    )


def test_create_then_get_roundtrips() -> None:
    repo = SyntheticRepository(patients=())
    created = repo.create(_patient())
    assert created.id == "pt-test-1"
    got = repo.get("pt-test-1")
    assert got == created


def test_add_observation_appends() -> None:
    repo = SyntheticRepository(patients=())
    repo.create(_patient())
    obs = Observation(date="2026-12-06", bmi=27.0, systolic_bp=120, hba1c=5.4)
    updated = repo.add_observation("pt-test-1", obs)
    assert obs in updated.observations
    assert obs in repo.get("pt-test-1").observations


def test_set_doctor_assigns_and_clears() -> None:
    repo = SyntheticRepository(patients=())
    repo.create(_patient())
    repo.set_doctor("pt-test-1", "dr-chen")
    assert repo.list_for_doctor("dr-chen")[0].id == "pt-test-1"
    repo.set_doctor("pt-test-1", None)
    assert repo.list_for_doctor("dr-chen") == ()
    assert repo.get("pt-test-1").assigned_doctor == ""
