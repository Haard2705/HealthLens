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
- [ ] T5 — EHR upload / list / preview (Postgres table)
- [ ] T6 — POST /admin/patients/{id}/assign (admin assigns doctor)
- [ ] T7 — Frontend API helpers + types
- [ ] T8 — Patient dashboard interactivity (score, readings, EHR)
- [ ] T9 — Admin assign UI
- [ ] T10 — (stretch) doctor views patient EHR

## Notes
<!-- append dated entries as tasks land -->
