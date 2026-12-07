# Design — Interactive patient journey, real patients across roles, EHR upload/preview

**Date:** 2026-12-06
**Status:** awaiting approval
**Author:** Haard (with Claude)

## Intent & why

Today a self-registered account is a "base" user with no patient record, so the
"My health" page can only show a saved questionnaire — it isn't interactive and
the person never becomes a real patient. We want HealthLens to behave like the
full-stack, three-role clinical platform it claims to be: a person **registers →
completes a questionnaire → becomes a real patient** with model-scored risk, can
**log readings** and **upload/preview an EHR PDF**, and that same patient then
**flows into the admin and doctor views**. This is the most convincing thing to
show in a live demo (tomorrow): it proves the roles are one connected system, not
three mockups.

## Goals

1. **Real patient on questionnaire completion** — a base user who finishes the
   questionnaire is promoted to a patient with a persisted record seeded from
   their answers (unassigned to any doctor).
2. **Score me** — the patient dashboard shows model-scored risk across the
   prediction-enabled conditions, computed from their record.
3. **Log a reading** — the patient adds a dated reading (BMI / blood pressure /
   HbA1c); the trend updates.
4. **EHR upload + preview** — the patient uploads a PDF and views it inline. No
   parsing/extraction — preview only. Stored in Postgres.
5. **Admin assigns a doctor** — a newly registered patient lands in an
   "unassigned" pool; an admin assigns a doctor, after which the doctor sees them.
6. Stay test-driven; CI (ruff, pytest, frontend lint/typecheck/build, compose)
   green throughout.

## Non-goals (explicitly deferred)

- PDF parsing / OCR / NLP — preview only for now.
- Patient choosing / requesting their own doctor (a future enhancement the user
  raised; admin-assigns is the model for now).
- UI redesign — a separate later phase.
- Supabase Storage for files — using Postgres `bytea` (see Approaches).
- Auto-assignment of doctors — patients are unassigned until an admin acts.

## Constraints

- Hosted frontend (Vercel) → ngrok → local Docker backend → Supabase/Postgres.
  The EHR preview must **fetch the PDF as a blob through `lib/api.ts`** so it
  carries the `ngrok-skip-browser-warning` header; a raw `<iframe src>` to the
  proxy would hit ngrok's interstitial.
- Commit attribution: **Haard only** (no co-author / generated-by lines).
- Rules: immutability, small focused files, explicit error handling, type
  annotations, PEP 8 / ruff; validate all input at the boundary.

## Approaches considered

**A. Deliver the loop (chosen overall shape = "Y").**
- *X — self-contained patient:* dashboard driven only by the signed-in user's
  inputs, no real patient record; doctor/admin keep synthetic data. Smallest, but
  the registered person never appears across roles. **Rejected** — it doesn't
  prove the full-stack story, which is the whole point of the demo.
- *Y — real patients across roles (CHOSEN):* questionnaire completion creates a
  persisted patient record that flows into admin/doctor views. More backend, but
  it is the authentic product.

**Doctor assignment.** Auto-assign (round-robin) vs **unassigned + admin assigns
(CHOSEN)**. Unassigned is more realistic triage and the user wants the admin to
own assignment; the small cost is one extra demo step (log in as admin, assign).

**EHR storage.** **Postgres `bytea` (CHOSEN, "A")** vs Supabase Storage (B) vs
container volume (C). A is self-contained, survives restarts, needs nothing new
provisioned — best for a reliable overnight build. B is cleaner long-term but is
another moving part to wire the night before a demo; C is ephemeral.

## The design

### Data model (new)
- New table in `backend/db/schema.sql`: **`ehr_documents`**
  `(id TEXT PK, patient_id TEXT FK→patients, filename TEXT, content_type TEXT,
  size_bytes INT, uploaded_at TIMESTAMPTZ, data BYTEA)`.
- Reuse existing tables/queries: `patients`, `doctor_patients` (assignment),
  `observations` (readings: `observed_on, bmi, systolic_bp, hba1c`),
  `questionnaire_answers`, `users`.

### Backend
1. **Repository write-path.** Extend `PatientRepository` with `create(patient)`,
   `add_observation(...)`, and `set_doctor(patient_id, doctor_id | None)`; implement
   in `SyntheticRepository` (in-memory) and `PostgresRepository` (the `INSERT_PATIENT`,
   `INSERT_ASSIGNMENT`, `INSERT_OBSERVATION` SQL already exist for seeding).
2. **Promotion on questionnaire save** (`POST /me/questionnaire`): when a base
   user saves a valid questionnaire, create a patient record seeded from the
   answers — name from registration; `age` from `age_band`; `sex`; `bmi`;
   `smoking_status` from `smoker`; `physically_active` from `phys_active`;
   `general_health` from `gen_health`; `conditions=[]`; `assigned_doctor=None`;
   `is_synthetic=False`. Link `user.patient_id`, promote role `base → patient`.
   Persist user (already persisted) and patient. Idempotent: a user who already
   has a record just updates their answers.
3. **Score me** (`GET /me/risks`): for each prediction-enabled, non-diagnosed
   condition, reuse `risk_context.supported_answers` + `predict.estimate` (the
   same path as `/patients/{id}/risk-context`) and return
   `[{condition, display_name, band, risk, ...}]`. Release gate respected.
4. **Log a reading** (`POST /me/observations`): body `{observed_on?, bmi?,
   systolic_bp?, hba1c?}` (at least one value, range-validated); append an
   observations row for the caller's patient; return the updated list.
5. **EHR** (patient-scoped):
   - `POST /me/ehr` (multipart): accept `application/pdf` only, size ≤ 10 MB,
     store bytes + metadata.
   - `GET /me/ehr`: list the caller's documents (metadata only).
   - `GET /me/ehr/{id}/file`: stream the PDF (owner-scoped, audited).
6. **Admin assign** (`POST /admin/patients/{id}/assign`, body `{doctor_id}`):
   set the patient's doctor via `set_doctor`; audited. `GET /admin/doctors`
   (or reuse existing data) to populate the admin's dropdown.

### Frontend
- **Questionnaire submit** → user becomes a patient → redirect to `/me`, now
  populated.
- **LivePatient dashboard**: "complete your profile" CTA when no record yet;
  otherwise profile tiles + **risk picture from `/me/risks`**; **Add-reading**
  form (BMI/BP/HbA1c) that posts and refreshes the trend; **EHR** widget — upload
  a PDF, list documents, **preview inline** (blob fetched via `lib/api.ts` →
  object URL → `<iframe>`); show an "awaiting doctor assignment" state when
  unassigned.
- **Admin view**: patient list now includes registered patients; an **Assign
  doctor** control (doctor dropdown → `POST assign`).
- **Doctor view**: assigned patients now include newly-assigned registered ones
  (stretch: view their EHR).

### Sequencing (to protect the demo)
1. Patient journey end-to-end (promotion → score → readings → EHR) — the
   centerpiece, independently demoable.
2. Admin-assign + doctor sees the patient — the cross-role proof.
3. Polish / stretch (doctor views EHR). If time runs short, (3) drops first;
   the core loop still demos.

## Left to the builder
- Exact `age_band → age` representative mapping (use the band midpoint).
- Reading types surfaced in the form (start with BMI + systolic/diastolic BP).
- Whether `GET /me/ehr/{id}/file` is also reachable by the patient's doctor/admin
  (owner-only for the must-have; widen as stretch).
