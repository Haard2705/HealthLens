"""Questionnaire answers a signed-in user saves about themselves (Phase 2, Task B).

One saved set per user: saving again replaces the previous answers. The fields and their
allowed values follow the canonical ML schema (``ml/src/schema.py``), so apart from height and
weight (kept only to refill the form) they map straight onto ``POST /predict``. Nothing here
is clinical record data, and the audit log records only that answers were saved, never the
answers themselves (ADR-0014).
"""

from __future__ import annotations

import threading
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any, Literal, Protocol

from pydantic import BaseModel, ConfigDict, Field


class QuestionnaireAnswers(BaseModel):
    """What the questionnaire asks. Age, sex and BMI are required; the rest may be skipped."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    age_band: int = Field(ge=1, le=13)
    sex: Literal["male", "female"]
    bmi: float = Field(ge=10, le=100)
    # What the person typed; kept so the form can be filled in again. Not model inputs.
    height_cm: float | None = Field(default=None, ge=100, le=250)
    weight_kg: float | None = Field(default=None, ge=25, le=350)
    smoker: Literal["daily", "some_days", "former", "never"] | None = None
    gen_health: int | None = Field(default=None, ge=1, le=5)
    phys_active: bool | None = None
    heavy_alcohol: bool | None = None
    fruit_daily: bool | None = None
    veg_daily: bool | None = None
    high_chol: bool | None = None


@dataclass(frozen=True)
class SavedQuestionnaire:
    user_id: str
    answers: dict[str, Any]
    saved_at: datetime


class QuestionnaireStore(Protocol):
    def get(self, user_id: str) -> SavedQuestionnaire | None: ...

    def save(self, user_id: str, answers: dict[str, Any]) -> SavedQuestionnaire: ...


class InMemoryQuestionnaireStore:
    """The default store: lives as long as the process, like the in-memory users."""

    def __init__(self) -> None:
        self._saved: dict[str, SavedQuestionnaire] = {}
        self._lock = threading.Lock()

    def get(self, user_id: str) -> SavedQuestionnaire | None:
        return self._saved.get(user_id)

    def save(self, user_id: str, answers: dict[str, Any]) -> SavedQuestionnaire:
        saved = SavedQuestionnaire(user_id, dict(answers), datetime.now(UTC))
        with self._lock:
            self._saved[user_id] = saved
        return saved
