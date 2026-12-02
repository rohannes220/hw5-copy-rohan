# 2026-12-01 — US-04 Manage vehicles

## Goal

Implement US-04 (mechanic creates and edits vehicles and links them to customers) on the backend
with TDD. Issue #6, branch `feature/6-us04-manage-vehicles`.

## Prompts used

- `/implement-story US-04` (skill v2).
- Answers to clarifying questions: create issue #6; `state` must be one of 50 states + DC;
  license plate trimmed + uppercased; `year` an integer from 2005 to the current year.
- Plan approval: "Approve. Make sure the red tests include 401 with no token and 403 with a
  customer token for both routes."

## What changed

- `docs/plans/us04-manage-vehicles.md`: plan (commit `be70e35`).
- Red (`0c0000c`): `tests/unit/vehicleService.test.js`, `tests/unit/authMiddleware.test.js`,
  `tests/integration/vehicles.test.js`; fixtures `tokenFor`, `vehicleInput`, `createVehicle`.
- Green (`a4347fb`): `middleware/auth.js` (`requireAuth`, `requireRole`), `verifyAccessToken`
  in `utils/jwt.js`, `models/Vehicle.js` (unique `{ state, licensePlate }` index),
  `services/vehicleService.js`, `controllers/vehicleController.js`, `routes/vehicleRoutes.js`
  mounted at `/api/vehicles` for mechanics only.

## Test results

- Baseline: 5 suites, 35 tests passing.
- Red: 25 new integration tests failed (route 404); the 2 new unit suites failed on missing
  modules; the 35 existing tests stayed green.
- Green: 8 suites, 107 tests passing. Lint and Prettier clean. Coverage: services 98.6% lines
  (`vehicleService.js` 98.3%, `authService.js` 100%), `middleware/auth.js` 100%.

## Problems

- At first the PATCH "unknown vehicle → 404" test passed during red, because the missing route
  also returns 404. It now also checks the `Vehicle not found` message, so it fails for the
  right reason.
- Index race: the fixtures insert straight into the collection, so the unique index might not
  exist yet when a test writes. The service awaits `Vehicle.init()` before each write.
