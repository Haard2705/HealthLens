"""EHR PDF upload, list and preview (owner-scoped, preview only — no parsing)."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.app.ehr import InMemoryEhrStore

API = "/api/v1"
PDF_BYTES = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"


def _patient_client(app: FastAPI, email: str) -> TestClient:
    client = TestClient(app)
    client.post(
        f"{API}/auth/register",
        json={"full_name": "EHR User", "email": email, "password": "password123"},
    )
    client.post(f"{API}/me/questionnaire", json={"age_band": 6, "sex": "female", "bmi": 26.0})
    return client


def _upload(client: TestClient, name: str, data: bytes, content_type: str = "application/pdf"):
    return client.post(f"{API}/me/ehr", files={"file": (name, data, content_type)})


# ---- store unit ----------------------------------------------------------------------------


def test_store_add_list_file_roundtrip() -> None:
    store = InMemoryEhrStore()
    doc = store.add("pt-1", "report.pdf", "application/pdf", PDF_BYTES)
    assert doc.size_bytes == len(PDF_BYTES)
    assert store.list_for("pt-1")[0].id == doc.id
    assert store.file(doc.id).data == PDF_BYTES


def test_store_delete_is_owner_scoped() -> None:
    store = InMemoryEhrStore()
    doc = store.add("pt-1", "report.pdf", "application/pdf", PDF_BYTES)
    assert store.delete(doc.id, "pt-2") is False  # wrong owner: not deleted
    assert store.file(doc.id) is not None
    assert store.delete(doc.id, "pt-1") is True
    assert store.file(doc.id) is None
    assert store.delete("ehr-missing", "pt-1") is False


# ---- routes --------------------------------------------------------------------------------


def test_upload_then_list_then_fetch(app: FastAPI) -> None:
    client = _patient_client(app, "ehr1@example.com")
    up = _upload(client, "labs.pdf", PDF_BYTES)
    assert up.status_code == 201, up.text
    doc_id = up.json()["id"]

    listing = client.get(f"{API}/me/ehr").json()["items"]
    assert any(d["id"] == doc_id and d["filename"] == "labs.pdf" for d in listing)

    file_resp = client.get(f"{API}/me/ehr/{doc_id}/file")
    assert file_resp.status_code == 200
    assert file_resp.headers["content-type"].startswith("application/pdf")
    assert file_resp.content == PDF_BYTES


def test_upload_rejects_non_pdf(app: FastAPI) -> None:
    client = _patient_client(app, "ehr2@example.com")
    resp = _upload(client, "notes.txt", b"hello", "text/plain")
    assert resp.status_code == 415
    assert client.get(f"{API}/me/ehr").json()["items"] == []


def test_upload_rejects_oversize(app: FastAPI) -> None:
    client = _patient_client(app, "ehr3@example.com")
    big = b"%PDF-1.4\n" + b"0" * (10 * 1024 * 1024 + 1)
    resp = _upload(client, "big.pdf", big)
    assert resp.status_code == 413
    assert client.get(f"{API}/me/ehr").json()["items"] == []


def test_fetch_other_users_doc_is_404(app: FastAPI) -> None:
    owner = _patient_client(app, "owner@example.com")
    doc_id = _upload(owner, "mine.pdf", PDF_BYTES).json()["id"]
    other = _patient_client(app, "other@example.com")
    assert other.get(f"{API}/me/ehr/{doc_id}/file").status_code == 404


def test_delete_removes_the_document(app: FastAPI) -> None:
    client = _patient_client(app, "ehrdel@example.com")
    doc_id = _upload(client, "labs.pdf", PDF_BYTES).json()["id"]
    assert client.delete(f"{API}/me/ehr/{doc_id}").status_code == 204
    assert client.get(f"{API}/me/ehr").json()["items"] == []


def test_delete_other_users_doc_is_404_and_keeps_it(app: FastAPI) -> None:
    owner = _patient_client(app, "ehrowner2@example.com")
    doc_id = _upload(owner, "mine.pdf", PDF_BYTES).json()["id"]
    other = _patient_client(app, "ehrother2@example.com")
    assert other.delete(f"{API}/me/ehr/{doc_id}").status_code == 404
    assert any(d["id"] == doc_id for d in owner.get(f"{API}/me/ehr").json()["items"])
