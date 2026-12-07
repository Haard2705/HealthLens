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

## Status: all must-haves done (backend 260 tests green; frontend builds clean).
## Next: verify end-to-end against the live stack, then deploy to Vercel for the hosted demo.

## Notes
<!-- append dated entries as tasks land -->
