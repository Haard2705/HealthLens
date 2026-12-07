"""GET /me/risks — the signed-in patient scored across the prediction-enabled conditions."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.testclient import TestClient

API = "/api/v1"
BANDS = {"low", "moderate", "high", "very high"}


def _patient_client(app: FastAPI, email: str, bmi: float = 33.0) -> TestClient:
    client = TestClient(app)
    client.post(
        f"{API}/auth/register",
        json={"full_name": "Risk Taker", "email": email, "password": "password123"},
    )
    client.post(f"{API}/me/questionnaire", json={"age_band": 9, "sex": "male", "bmi": bmi})
    return client


def test_me_risks_returns_scored_conditions(trained_app: FastAPI) -> None:
    client = _patient_client(trained_app, "risk1@example.com")
    resp = client.get(f"{API}/me/risks")
    assert resp.status_code == 200, resp.text
    items = resp.json()["items"]
    scored = [it for it in items if not it["already_diagnosed"]]
    assert scored, items
    assert scored[0]["risk_band"] in BANDS


def test_me_risks_omits_blocked_conditions(trained_app: FastAPI) -> None:
    client = _patient_client(trained_app, "risk2@example.com")
    conditions = {it["condition"] for it in client.get(f"{API}/me/risks").json()["items"]}
    assert "asthma" not in conditions  # gate-blocked (weak) -> omitted
    assert "depression" not in conditions  # gate-blocked (sensitive) -> omitted


def test_me_risks_requires_patient_role(app: FastAPI) -> None:
    client = TestClient(app)
    client.post(
        f"{API}/auth/register",
        json={"full_name": "Just Based", "email": "based@example.com", "password": "password123"},
    )
    # No questionnaire yet -> still a base user -> not allowed at a patient-only route.
    assert client.get(f"{API}/me/risks").status_code == 403
