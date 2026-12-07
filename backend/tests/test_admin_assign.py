"""Admin assigns a doctor to a patient; the doctor then sees them."""

from __future__ import annotations

from collections.abc import Callable

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.tests.conftest import ADMIN, CHEN

API = "/api/v1"


def _register_patient(app: FastAPI, email: str) -> tuple[TestClient, str]:
    client = TestClient(app)
    client.post(
        f"{API}/auth/register",
        json={"full_name": "New Patient", "email": email, "password": "password123"},
    )
    client.post(f"{API}/me/questionnaire", json={"age_band": 6, "sex": "female", "bmi": 26.0})
    patient_id = client.get(f"{API}/auth/me").json()["patient_id"]
    return client, patient_id


def test_admin_lists_registered_patient_as_unassigned(
    app: FastAPI, login_as: Callable[[str], TestClient]
) -> None:
    _, patient_id = _register_patient(app, "reg1@example.com")
    admin = login_as(ADMIN)
    patients = admin.get(f"{API}/admin/patients").json()["items"]
    mine = next(p for p in patients if p["id"] == patient_id)
    assert mine["assigned_doctor"] == ""


def test_admin_assign_sets_doctor_and_doctor_sees_patient(
    app: FastAPI, login_as: Callable[[str], TestClient]
) -> None:
    _, patient_id = _register_patient(app, "reg2@example.com")
    admin = login_as(ADMIN)
    assert any(d["id"] == "dr-chen" for d in admin.get(f"{API}/admin/doctors").json()["items"])

    resp = admin.post(f"{API}/admin/patients/{patient_id}/assign", json={"doctor_id": "dr-chen"})
    assert resp.status_code == 200, resp.text
    assert resp.json()["assigned_doctor"] == "dr-chen"

    chen = login_as(CHEN)
    seen = {p["id"] for p in chen.get(f"{API}/doctor/patients").json()["items"]}
    assert patient_id in seen


def test_admin_assign_unknown_patient_404(
    app: FastAPI, login_as: Callable[[str], TestClient]
) -> None:
    admin = login_as(ADMIN)
    resp = admin.post(f"{API}/admin/patients/pt-nope/assign", json={"doctor_id": "dr-chen"})
    assert resp.status_code == 404


def test_admin_assign_rejects_unknown_doctor(
    app: FastAPI, login_as: Callable[[str], TestClient]
) -> None:
    _, patient_id = _register_patient(app, "reg3@example.com")
    admin = login_as(ADMIN)
    resp = admin.post(f"{API}/admin/patients/{patient_id}/assign", json={"doctor_id": "dr-nobody"})
    assert resp.status_code == 422
