# Build log — Interactive patient journey + EHR

Branch: `feat/interactive-patient-ehr` (off `main`)
Spec: `docs/superpowers/specs/2026-12-06-interactive-patient-ehr-design.md`
Approach: Y (registered users become real patients across roles). Unassigned → admin assigns. EHR = Postgres bytea, preview only.

## Progress

- [x] Setup: feature branch + committed design/plan/log.
- [x] T1 — Repository write-path (create / add_observation / set_doctor) — unit + PG integration tests
- [x] T2 — Promote base user → patient on questionnaire completion — idempotent
- [x] T3 — GET /me/risks (score me) — reuses gate+estimate, omits blocked/unavailable
- [x] T4 — POST /me/observations (log a reading) — validated, persisted
- [x] T5 — EHR upload / list / preview (Postgres table) — validated, owner-scoped, audited
- [x] T6 — POST /admin/patients/{id}/assign (admin assigns doctor) — + GET /admin/patients, /admin/doctors
- [x] T7 — Frontend API helpers (apiUpload/apiBlob) + types (RiskScore, EhrDoc)
- [x] T8 — Patient dashboard interactivity (score, readings, EHR preview); questionnaire→refresh→/me
- [x] T9 — Admin assign UI (patients table + doctor dropdown)
- [ ] T10 — (stretch) doctor views patient EHR — deferred

## Status: all must-haves done; shipped via PR #33 (merged to main, production deployed).
## Post-merge fixes in PR #34 (OPEN — merge in the morning to deploy):
##   - fix: Sparkline crashed the live /me dashboard for a NEW patient (empty readings) → "Application error" on production. Fixed (empty-state + single-point guard).
##   - test: Postgres integration tests now clean up (were breaking the exact-count CI test).

## MORNING TO-DO (demo day):
## 1. Merge PR #34 → wait ~2 min for Vercel production rebuild (fixes the crash).
## 2. Ensure Docker (api) + ngrok tunnel are running (ngrok URL baked into Vercel BACKEND_URL; prod backend = local Docker via ngrok).
## 3. Optional: purge my smoke-test patients from Supabase (smoke_*, a couple pt-* rows) so admin/doctor lists are clean.
## 4. Demo flow: register → questionnaire → risk picture → log a reading → upload+preview EHR → admin assigns doctor → doctor sees patient.

## Notes
<!-- append dated entries as tasks land -->
