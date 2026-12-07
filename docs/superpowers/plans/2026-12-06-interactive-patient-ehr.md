# Interactive Patient Journey, Real Patients Across Roles, EHR Upload/Preview — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A self-registered user who completes the questionnaire becomes a real, persisted patient with model-scored risk, can log readings and upload/preview an EHR PDF, and is picked up by the admin (who assigns a doctor) and then the doctor.

**Architecture:** Extend the read-only `PatientRepository` with a runtime write-path (create patient, add observation, set doctor). Promotion happens in `POST /me/questionnaire`. New self-service endpoints (`GET /me/risks`, `POST /me/observations`, `POST/GET /me/ehr`) hang off the caller's own record; `POST /admin/patients/{id}/assign` lets an admin assign a doctor. EHR PDFs are stored in a new Postgres `ehr_documents` table (`bytea`). Frontend wires these into the patient dashboard, admin view, and (stretch) doctor view.

**Tech Stack:** FastAPI + SQLAlchemy Core (raw SQL in `db/queries.py`) + psycopg/Postgres (Supabase); Next.js 15 App Router + TypeScript; pytest; Vitest/typecheck + `next build` for the frontend.

**Spec:** `docs/superpowers/specs/2026-12-06-interactive-patient-ehr-design.md`

## Global Constraints

- Commit attribution: **Haard only** — no `Co-Authored-By` and no "Generated with" footer.
- No parsing/OCR of EHRs — **preview only**. PDFs stored in Postgres `bytea`, max **10 MB**, `application/pdf` only.
- New patients are **unassigned** (`assigned_doctor == ""`); only an **admin** assigns a doctor. No auto-assign.
- `Patient`, `Observation`, `Medication` are `@dataclass(frozen=True)` — never mutate; build new instances.
- Promotion maps questionnaire → patient: `age_band`→band-midpoint age; `sex`; `bmi`; `smoker`→`smoking_status`; `phys_active`→`physically_active`; `gen_health`→`general_health`; `conditions=()`; `is_synthetic=False`.
- All SQL parameterised (`:name`), table/column names match `backend/db/schema.sql`.
- Keep CI green: `ruff check/format`, `pytest`, frontend `lint`/`typecheck`/`build`, `docker compose config`.
- EHR preview on the frontend must fetch the PDF as a **blob through `lib/api.ts`** (carries `ngrok-skip-browser-warning`), then render via an object URL — never a raw `<iframe src="/api/...">`.

## Review Focus

- **Promotion idempotency / double submit:** a user who already has a record re-posting the questionnaire must update answers, not create a second patient or overwrite their doctor assignment. (Task 2 test.)
- **EHR content-type & size spoofing:** a non-PDF, an oversized file, or a `.pdf` with a wrong magic/MIME must be rejected with a clear 4xx, not stored. (Task 5 test.)
- **EHR cross-tenant read:** `GET /me/ehr/{id}/file` for a document the caller does not own returns the uniform 404, never another user's bytes. (Task 5 test.)
- **Scoring with an incomplete profile:** a patient whose questionnaire skipped optional fields still gets a score for conditions whose features are satisfied, and conditions it can't score are omitted, not errored. (Task 3 test.)
- **Assigning to a non-existent or non-doctor id:** `POST /admin/patients/{id}/assign` with a bad `doctor_id` or unknown patient returns 4xx and does not half-write. (Task 6 test.)

---

### Task 1: Repository write-path (create patient, add observation, set doctor)

**Files:**
- Modify: `backend/app/data/repository.py` (Protocol + `SyntheticRepository`)
- Modify: `backend/app/db/stores.py` (`PostgresRepository`)
- Modify: `backend/app/db/queries.py` (add `DELETE_ASSIGNMENTS`)
- Test: `backend/tests/test_repository_writes.py`, extend `backend/tests/test_db.py`

**Interfaces:**
- Produces on `PatientRepository`:
  - `create(self, patient: Patient) -> Patient`
  - `add_observation(self, patient_id: str, obs: Observation) -> Patient` (returns the updated patient; raises `KeyError`/returns `None`-safe per existing style if unknown)
  - `set_doctor(self, patient_id: str, doctor_id: str | None) -> Patient` (`None`/`""` clears the assignment)

- [ ] **Step 1: Write failing tests** in `test_repository_writes.py` against `SyntheticRepository`:
  - `test_create_then_get_roundtrips` — create a `Patient`, `get` returns an equal record.
  - `test_add_observation_appends_in_date_order` — after `add_observation`, `get(id).observations` includes it.
  - `test_set_doctor_assigns_and_clears` — `set_doctor(id, "dr-chen")` then `list_for_doctor("dr-chen")` includes it; `set_doctor(id, None)` removes it.
- [ ] **Step 2: Run** `pytest backend/tests/test_repository_writes.py -v` — expect FAIL (methods undefined).
- [ ] **Step 3: Implement** the three methods on `SyntheticRepository` (immutably rebuild the stored `Patient` with `dataclasses.replace`).
- [ ] **Step 4: Implement** the three methods on `PostgresRepository` using `INSERT_PATIENT` (+ `INSERT_CONDITION` for any conditions), `INSERT_OBSERVATION`, and for `set_doctor` `DELETE_ASSIGNMENTS` then `INSERT_ASSIGNMENT` (skip insert when clearing). Add `DELETE_ASSIGNMENTS = "DELETE FROM doctor_patients WHERE patient_id = :patient_id"` to `queries.py`. Return `self.get(patient_id)`.
- [ ] **Step 5: Add** Postgres-backed cases to `test_db.py` (guarded the same way existing Postgres tests are).
- [ ] **Step 6: Run** `pytest backend/tests/test_repository_writes.py backend/tests/test_db.py -v` — expect PASS.
- [ ] **Step 7: Commit** (`feat(backend): add patient write-path to the repository`).

### Task 2: Promote base user to patient on questionnaire completion

**Files:**
- Create: `backend/app/promotion.py` (`patient_from_answers`)
- Modify: `backend/app/routers/me.py` (`save_my_questionnaire`)
- Test: `backend/tests/test_promotion.py`, extend `backend/tests/test_me.py`

**Interfaces:**
- Consumes: Task 1 `repo.create`.
- Produces: `patient_from_answers(user: User, answers: dict) -> Patient` in `promotion.py` (generates a patient id, e.g. `pt-<short-uuid>`, `assigned_doctor=""`, `is_synthetic=False`).

- [ ] **Step 1: Write failing tests**:
  - `test_patient_from_answers_maps_profile` — age_band 7 → an age in the band; `smoker="former"`→`smoking_status` mapped; `is_synthetic is False`; `assigned_doctor == ""`.
  - `test_saving_questionnaire_promotes_base_user` (`test_me.py`) — a base user posting a valid questionnaire becomes `role == patient` with a linked `patient_id`, and `GET /me/record` then returns 200.
  - `test_resaving_questionnaire_is_idempotent` — a second POST updates answers, keeps the same `patient_id`, does **not** change `assigned_doctor`.
- [ ] **Step 2: Run** `pytest backend/tests/test_promotion.py backend/tests/test_me.py -v` — expect FAIL.
- [ ] **Step 3: Implement** `patient_from_answers` (band-midpoint age; `smoker`/`phys_active`/`gen_health` mapping to the same vocabulary the synthetic patients use).
- [ ] **Step 4: Implement** promotion in `save_my_questionnaire`: after saving answers, if the user has no `patient_id`, `repo.create(patient_from_answers(...))`, then persist the user with `role=Role.PATIENT, patient_id=...` via `state.users.add(replace(user, ...))`. Audit the promotion.
- [ ] **Step 5: Run** the tests — expect PASS; then `pytest backend/tests -q`.
- [ ] **Step 6: Commit** (`feat(backend): promote user to patient on questionnaire completion`).

### Task 3: Score me — `GET /me/risks`

**Files:**
- Modify: `backend/app/risk_context.py` (add `score_patient`)
- Modify: `backend/app/routers/me.py` (new route)
- Test: extend `backend/tests/test_me.py`

**Interfaces:**
- Consumes: existing `catalog.list_conditions`, `predict.usable_model`, `risk_context.supported_answers`, `predict.estimate`.
- Produces: `score_patient(state, patient) -> list[dict]` — one entry per prediction-enabled, non-diagnosed condition that can be scored: `{condition, display_name, band, risk, ...}`. Conditions whose features aren't satisfied or that the gate blocks are omitted.

- [ ] **Step 1: Write failing tests**:
  - `test_me_risks_returns_scored_conditions` — a promoted patient gets a non-empty list with `band` in the risk bands.
  - `test_me_risks_omits_unscorable_conditions` — with optional answers skipped, unscorable conditions are absent (not an error).
  - `test_me_risks_requires_patient_role` — a base user (no record) gets the uniform 404/empty per existing style.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** `score_patient` (loop enabled conditions, reuse the `/patients/{id}/risk-context` path per condition, skip `GATE`/`UNAVAILABLE`/unsatisfied features) and `GET /me/risks` returning `{"items": score_patient(...)}`.
- [ ] **Step 4: Run** the tests — expect PASS.
- [ ] **Step 5: Commit** (`feat(backend): score the signed-in patient across enabled conditions`).

### Task 4: Log a reading — `POST /me/observations`

**Files:**
- Modify: `backend/app/routers/me.py`
- Create: request model `ObservationIn` (in `schemas.py`)
- Test: extend `backend/tests/test_me.py`

**Interfaces:**
- Consumes: Task 1 `repo.add_observation`.
- Produces: `ObservationIn` = `{observed_on: date (default today), bmi: float (10–100), systolic_bp: int (70–260), hba1c: float (3–20)}` (all three values required to match the `observations` schema).

- [ ] **Step 1: Write failing tests**: `test_post_observation_appends_and_returns_list`; `test_post_observation_rejects_out_of_range`; `test_post_observation_requires_own_record`.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** `ObservationIn` and `POST /me/observations` (build `Observation`, `repo.add_observation`, return the updated `{"items": [...]}` as `/me/observations` GET does).
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** (`feat(backend): let a patient log a reading`).

### Task 5: EHR storage + endpoints

**Files:**
- Modify: `backend/db/schema.sql` (new `ehr_documents` table)
- Modify: `backend/app/db/queries.py` (`INSERT_EHR`, `SELECT_EHR_FOR_PATIENT`, `SELECT_EHR_FILE`)
- Create: `backend/app/ehr.py` (`EhrStore` Protocol + `InMemoryEhrStore`), `backend/app/db` Postgres impl in `stores.py` (`PostgresEhrStore`)
- Modify: `backend/app/storage.py` (add `ehr` to `StorageBackend`), `backend/app/state.py` (default `InMemoryEhrStore`), `backend/app/routers/me.py`
- Test: `backend/tests/test_ehr.py`

**Interfaces:**
- Produces `EhrStore`: `add(patient_id, filename, content_type, data) -> EhrDoc`; `list_for(patient_id) -> tuple[EhrDoc, ...]`; `file(doc_id) -> EhrFile | None` (`EhrFile` = metadata + `bytes`). `EhrDoc` metadata = `{id, filename, content_type, size_bytes, uploaded_at}`.
- `ehr_documents(id TEXT PK, patient_id TEXT NOT NULL REFERENCES patients(id), filename TEXT, content_type TEXT, size_bytes INT, uploaded_at TIMESTAMPTZ DEFAULT now(), data BYTEA NOT NULL)`.

- [ ] **Step 1: Write failing tests** (against `InMemoryEhrStore` + the routes with TestClient):
  - `test_upload_then_list_then_fetch` — upload a tiny valid PDF, it appears in the list, `/file` returns the same bytes with `content-type: application/pdf`.
  - `test_upload_rejects_non_pdf` and `test_upload_rejects_oversize` → 4xx, nothing stored.
  - `test_fetch_other_users_doc_is_404` — a second user's doc id yields 404.
- [ ] **Step 2: Run** `pytest backend/tests/test_ehr.py -v` — expect FAIL.
- [ ] **Step 3: Implement** `ehr.py` (store + validation: `%PDF` magic + MIME + 10 MB cap), the three routes (`POST /me/ehr` multipart, `GET /me/ehr`, `GET /me/ehr/{id}/file` via `StreamingResponse`/`Response`), owner-scoped + audited.
- [ ] **Step 4: Implement** `PostgresEhrStore` + queries, wire into `StorageBackend`/`open_postgres`/`state.py` defaults; add the table to `schema.sql`.
- [ ] **Step 5: Run** `pytest backend/tests/test_ehr.py -v` and `docker compose -f docker-compose.yml config --quiet` — expect PASS; confirm `schema.sql` still valid.
- [ ] **Step 6: Commit** (`feat(backend): EHR PDF upload, list and preview (Postgres)`).

### Task 6: Admin assigns a doctor — `POST /admin/patients/{id}/assign`

**Files:**
- Modify: `backend/app/routers/admin.py` (assign route + `GET /admin/doctors`, `GET /admin/patients`)
- Create: `AssignRequest` in `schemas.py`
- Test: extend `backend/tests/test_admin.py`

**Interfaces:**
- Consumes: Task 1 `repo.set_doctor`.
- Produces: `AssignRequest = {doctor_id: str}`; `POST /admin/patients/{patient_id}/assign` → updated `PatientRecord`; `GET /admin/patients` → all patients (summaries, incl. unassigned); `GET /admin/doctors` → `[{id,name}]`.

- [ ] **Step 1: Write failing tests**: `test_admin_assign_sets_doctor_and_doctor_sees_patient` (assign → `list_for_doctor` includes the patient); `test_admin_assign_unknown_patient_404`; `test_admin_assign_rejects_non_doctor_id`.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** the routes (validate `doctor_id` is a known doctor; `repo.set_doctor`; audit).
- [ ] **Step 4: Run** `pytest backend/tests -q` — expect PASS.
- [ ] **Step 5: Commit** (`feat(backend): admin assigns a doctor to a patient`).

### Task 7: Frontend API + types for the new endpoints

**Files:**
- Modify: `frontend/lib/api.ts` (add `apiUpload`, `apiBlob`), `frontend/lib/types.ts`, `frontend/lib/livePatient.ts`
- Test: `frontend/lib/__tests__/livePatient.test.ts` (if a test runner is present; else typecheck gate)

**Interfaces:**
- Produces: `apiUpload<T>(path, formData)` (POST multipart; still sends the ngrok header, no JSON `Content-Type`); `apiBlob(path, signal?) -> Promise<Blob>` (GET returning a blob, used for EHR preview). Types: `RiskItem`, `EhrDoc`, `ObservationIn`.

- [ ] **Step 1:** If a frontend test runner exists, write a failing unit test for `toPatientDashboard` using `/me/risks` output; otherwise record that verification is `typecheck` + live check.
- [ ] **Step 2–3:** Implement `apiUpload`/`apiBlob` and the types; update `toPatientDashboard` to take risks from `/me/risks`.
- [ ] **Step 4:** `cd frontend && npm run typecheck && npm run build` — expect clean.
- [ ] **Step 5: Commit** (`feat(frontend): API helpers and types for risks, readings and EHR`).

### Task 8: Patient dashboard interactivity

**Files:**
- Modify: `frontend/components/dashboards/LivePatient.tsx`, `PatientDashboardView.tsx`
- Create: `frontend/components/patient/AddReading.tsx`, `frontend/components/patient/EhrPanel.tsx`
- Modify: `frontend/app/welcome/questionnaire/QuestionnaireForm.tsx` (redirect to `/me` after save)

**Interfaces:** Consumes Task 7 helpers and the Task 3/4/5 endpoints.

- [ ] **Step 1:** "Complete your profile" state when the user has no record yet (base user) linking to the questionnaire.
- [ ] **Step 2:** Risk picture driven by `GET /me/risks`; "awaiting doctor assignment" note when unassigned.
- [ ] **Step 3:** `AddReading` form (BMI + systolic BP + HbA1c) → `POST /me/observations` → refetch trend.
- [ ] **Step 4:** `EhrPanel` — upload a PDF (`apiUpload`), list documents, preview inline (`apiBlob` → `URL.createObjectURL` → `<iframe>`); revoke the URL on unmount.
- [ ] **Step 5:** `cd frontend && npm run typecheck && npm run build`; verify end-to-end against the live stack (register → questionnaire → score → add reading → upload/preview EHR).
- [ ] **Step 6: Commit** (`feat(frontend): interactive patient dashboard — score, readings, EHR`).

### Task 9: Admin assign UI + registered patients visible

**Files:**
- Modify: `frontend/app/admin/AdminView.tsx`
- Create: `frontend/components/admin/AssignDoctor.tsx`

**Interfaces:** Consumes Task 6 endpoints.

- [ ] **Step 1:** List all patients (incl. registered/unassigned) with an "unassigned" badge.
- [ ] **Step 2:** `AssignDoctor` — doctor dropdown (`GET /admin/doctors`) → `POST /admin/patients/{id}/assign` → refresh.
- [ ] **Step 3:** `cd frontend && npm run typecheck && npm run build`; verify: admin assigns → doctor view shows the patient.
- [ ] **Step 4: Commit** (`feat(frontend): admin assigns a doctor to a patient`).

### Task 10 (stretch): Doctor views a patient's EHR

**Files:** Modify `backend/app/routers/doctor.py` (`GET /doctor/patients/{id}/ehr` + file, access-scoped) and `frontend/app/doctor/[id]/page.tsx`.

- [ ] Only if Tasks 1–9 are solid. Reuse `EhrStore` with doctor/admin access scoping; mirror `EhrPanel` read-only. Tests mirror Task 5's scoping. Commit (`feat: doctor can view an assigned patient's EHR`).
