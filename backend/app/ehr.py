"""EHR documents: a patient uploads a PDF and previews it later. Preview only — no parsing.

Files are stored as bytes (in memory by default, in the ``ehr_documents`` table on Postgres).
Validation is deliberately strict and cheap: the declared content type must be PDF, the bytes
must begin with the ``%PDF`` magic, and the file must be within ``MAX_BYTES``.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Protocol
from uuid import uuid4

from .errors import AppError

MAX_BYTES = 10 * 1024 * 1024  # 10 MB
PDF_MAGIC = b"%PDF"
PDF_CONTENT_TYPE = "application/pdf"


@dataclass(frozen=True)
class EhrDoc:
    """Metadata for one stored document (never the bytes)."""

    id: str
    patient_id: str
    filename: str
    content_type: str
    size_bytes: int
    uploaded_at: datetime

    def as_dict(self) -> dict[str, object]:
        return {
            "id": self.id,
            "filename": self.filename,
            "content_type": self.content_type,
            "size_bytes": self.size_bytes,
            "uploaded_at": self.uploaded_at.isoformat(),
        }


@dataclass(frozen=True)
class EhrFile:
    """A document's bytes plus the little the route needs to serve and scope them."""

    patient_id: str
    filename: str
    content_type: str
    data: bytes


def validate_pdf(content_type: str | None, data: bytes) -> None:
    """Raise 415 for anything that is not a PDF, 413 for anything too large."""
    if (content_type or "").split(";")[0].strip() != PDF_CONTENT_TYPE or not data.startswith(
        PDF_MAGIC
    ):
        raise AppError(415, "unsupported_media_type", "Only PDF files can be uploaded.")
    if len(data) > MAX_BYTES:
        raise AppError(413, "file_too_large", "The file must be 10 MB or smaller.")


def new_doc_id() -> str:
    return f"ehr-{uuid4().hex[:12]}"


class EhrStore(Protocol):
    def add(self, patient_id: str, filename: str, content_type: str, data: bytes) -> EhrDoc: ...

    def list_for(self, patient_id: str) -> tuple[EhrDoc, ...]: ...

    def file(self, doc_id: str) -> EhrFile | None: ...

    def delete(self, doc_id: str, patient_id: str) -> bool: ...


class InMemoryEhrStore:
    """The default store: lives as long as the process, like the in-memory users."""

    def __init__(self) -> None:
        self._docs: dict[str, EhrDoc] = {}
        self._data: dict[str, bytes] = {}

    def add(self, patient_id: str, filename: str, content_type: str, data: bytes) -> EhrDoc:
        doc = EhrDoc(
            id=new_doc_id(),
            patient_id=patient_id,
            filename=filename,
            content_type=content_type,
            size_bytes=len(data),
            uploaded_at=datetime.now(UTC),
        )
        self._docs[doc.id] = doc
        self._data[doc.id] = data
        return doc

    def list_for(self, patient_id: str) -> tuple[EhrDoc, ...]:
        docs = (d for d in self._docs.values() if d.patient_id == patient_id)
        return tuple(sorted(docs, key=lambda d: d.uploaded_at, reverse=True))

    def file(self, doc_id: str) -> EhrFile | None:
        doc = self._docs.get(doc_id)
        if doc is None:
            return None
        return EhrFile(doc.patient_id, doc.filename, doc.content_type, self._data[doc.id])

    def delete(self, doc_id: str, patient_id: str) -> bool:
        doc = self._docs.get(doc_id)
        if doc is None or doc.patient_id != patient_id:
            return False
        del self._docs[doc_id]
        self._data.pop(doc_id, None)
        return True
