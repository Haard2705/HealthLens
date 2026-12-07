"""Saving and reading back a user's own questionnaire answers (Task B)."""

from __future__ import annotations

from backend.tests.conftest import ADMIN, CHEN, JORDAN, audit_events

URL = "/api/v1/me/questionnaire"
ANSWERS = {
    "age_band": 3,
    "sex": "female",
    "bmi": 24.8,
    "height_cm": 175,
    "weight_kg": 76,
    "smoker": "never",
    "phys_active": True,
    "veg_daily": False,
}


def test_nothing_saved_yet_answers_with_nulls(login_as):
    response = login_as(JORDAN).get(URL)
    assert response.status_code == 200
    assert response.json() == {"answers": None, "saved_at": None}


def test_save_then_read_back(login_as):
    client = login_as(JORDAN)
    saved = client.post(URL, json=ANSWERS)
    assert saved.status_code == 200, saved.text
    assert saved.json()["answers"] == ANSWERS
    assert saved.json()["saved_at"]
    assert client.get(URL).json()["answers"] == ANSWERS


def test_saving_again_replaces_and_drops_skipped_questions(login_as):
    client = login_as(JORDAN)
    client.post(URL, json=ANSWERS)
    second = {"age_band": 4, "sex": "female", "bmi": 25.0, "gen_health": None}
    client.post(URL, json=second)
    assert client.get(URL).json()["answers"] == {"age_band": 4, "sex": "female", "bmi": 25.0}


def test_each_user_sees_only_their_own(login_as):
    login_as(JORDAN).post(URL, json=ANSWERS)
    assert login_as(CHEN).get(URL).json()["answers"] is None
    assert login_as(ADMIN).get(URL).json()["answers"] is None


def test_signed_out_is_401(anon):
    assert anon.get(URL).status_code == 401
    assert anon.post(URL, json=ANSWERS).status_code == 401


def test_bad_values_are_rejected(login_as):
    client = login_as(JORDAN)
    for bad in (
        {**ANSWERS, "age_band": 14},
        {**ANSWERS, "sex": "other"},
        {**ANSWERS, "bmi": 5},
        {**ANSWERS, "height_cm": 20},
        {**ANSWERS, "smoker": "sometimes"},
        {**ANSWERS, "favourite_colour": "blue"},
        {"sex": "female", "bmi": 24.8},
    ):
        assert client.post(URL, json=bad).status_code == 422, bad
    assert client.get(URL).json()["answers"] is None


def test_save_is_audited_without_the_answers(app, login_as):
    login_as(JORDAN).post(URL, json=ANSWERS)
    events = audit_events(app, action="questionnaire.save")
    assert len(events) == 1
    assert events[0]["outcome"] == "allowed"
    assert "never" not in str(events[0]) and "24.8" not in str(events[0])
