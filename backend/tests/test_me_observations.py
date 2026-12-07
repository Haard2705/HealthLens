"""POST /me/observations — a patient logs a reading and the trend reflects it."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.testclient import TestClient

API = "/api/v1"


def _patient_client(app: FastAPI, email: str) -> TestClient:
    client = TestClient(app)
    client.post(
        f"{API}/auth/register",
        json={"full_name": "Reader", "email": email, "password": "password123"},
    )
    client.post(f"{API}/me/questionnaire", json={"age_band": 6, "sex": "female", "bmi": 26.0})
    return client


def test_post_observation_appends_and_returns_list(app: FastAPI) -> None:
    client = _patient_client(app, "reading1@example.com")
    resp = client.post(
        f"{API}/me/observations",
        json={"observed_on": "2026-12-06", "bmi": 25.6, "systolic_bp": 122, "hba1c": 5.5},
    )
    assert resp.status_code == 201, resp.text
    items = resp.json()["items"]
    assert any(o["date"] == "2026-12-06" and o["systolic_bp"] == 122 for o in items)
    # And the GET endpoint now sees it too.
    assert any(
        o["date"] == "2026-12-06" for o in client.get(f"{API}/me/observations").json()["items"]
    )


def test_post_observation_rejects_out_of_range(app: FastAPI) -> None:
    client = _patient_client(app, "reading2@example.com")
    resp = client.post(
        f"{API}/me/observations",
        json={"bmi": 500.0, "systolic_bp": 122, "hba1c": 5.5},
    )
    assert resp.status_code == 422


def test_post_observation_requires_patient_role(app: FastAPI) -> None:
    client = TestClient(app)
    client.post(
        f"{API}/auth/register",
        json={"full_name": "No Record", "email": "norecord@example.com", "password": "password123"},
    )
    resp = client.post(
        f"{API}/me/observations", json={"bmi": 25.0, "systolic_bp": 120, "hba1c": 5.4}
    )
    assert resp.status_code == 403
