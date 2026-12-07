"""Promotion: a base user who completes the questionnaire becomes a real patient."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.app.promotion import patient_from_answers
from backend.app.risk_context import age_band
from backend.app.users import Role, User

API = "/api/v1"


def _base_user() -> User:
    return User(
        id="u-newbie",
        email="newbie@example.com",
        display_name="New Bie",
        role=Role.BASE,
        password_hash="x",
    )


def test_patient_from_answers_maps_profile() -> None:
    answers = {"age_band": 7, "sex": "male", "bmi": 30.2, "smoker": "former", "gen_health": 2}
    patient = patient_from_answers(_base_user(), answers)
    assert patient.name == "New Bie"
    assert age_band(patient.age) == 7  # band round-trips through the representative age
    assert patient.sex == "male"
    assert patient.bmi == 30.2
    assert patient.smoking_status == "former"
    assert patient.general_health == 2
    assert patient.conditions == ()
    assert patient.assigned_doctor == ""
    assert patient.is_synthetic is False
    assert patient.id.startswith("pt-")


def test_patient_from_answers_defaults_optional_fields() -> None:
    patient = patient_from_answers(_base_user(), {"age_band": 3, "sex": "female", "bmi": 22.0})
    assert isinstance(patient.smoking_status, str)
    assert isinstance(patient.physically_active, bool)
    assert 1 <= patient.general_health <= 5


def _register(app: FastAPI, email: str) -> TestClient:
    client = TestClient(app)
    resp = client.post(
        f"{API}/auth/register",
        json={"full_name": "Case Study", "email": email, "password": "password123"},
    )
    assert resp.status_code == 201, resp.text
    assert resp.json()["role"] == "base"
    return client


def test_saving_questionnaire_promotes_base_user(app: FastAPI) -> None:
    client = _register(app, "promote-me@example.com")
    saved = client.post(
        f"{API}/me/questionnaire", json={"age_band": 6, "sex": "female", "bmi": 26.4}
    )
    assert saved.status_code == 200, saved.text

    who = client.get(f"{API}/auth/me").json()
    assert who["role"] == "patient"
    assert who["patient_id"] is not None

    record = client.get(f"{API}/me/record")
    assert record.status_code == 200, record.text
    assert record.json()["sex"] == "female"


def test_resaving_questionnaire_is_idempotent(app: FastAPI) -> None:
    client = _register(app, "idempotent@example.com")
    client.post(f"{API}/me/questionnaire", json={"age_band": 6, "sex": "female", "bmi": 26.4})
    first = client.get(f"{API}/auth/me").json()["patient_id"]
    client.post(f"{API}/me/questionnaire", json={"age_band": 6, "sex": "female", "bmi": 28.0})
    second = client.get(f"{API}/auth/me").json()["patient_id"]
    assert first == second
    assert client.get(f"{API}/me/record").json()["assigned_doctor"] == ""
