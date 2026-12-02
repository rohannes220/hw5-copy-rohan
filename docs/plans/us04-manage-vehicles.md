# US-04 Manage Vehicles: exploration summary and plan

Issue: #6. Branch: `feature/6-us04-manage-vehicles`.

## Context

US-04: a mechanic creates and edits vehicles and links each one to a customer. A vehicle records
make, model, year, color, state, license plate, and owner. `state` + `licensePlate` is unique.
PRD §7: Vehicle = make, model, year, color, state (US state code), licensePlate, owner (ref
Customer); Customer stores no vehicle array. PRD §8 endpoints (Mechanic only):

- `POST /api/vehicles`: create a vehicle and link it to a customer.
- `PATCH /api/vehicles/:vehicleId`: edit a vehicle or its customer link.

No other vehicle endpoints are added (`GET /api/me/vehicles` belongs to US-06). Backend only.

## What exists (US-01, US-02)

- `routes → controllers → services → models` for auth; `AppError` + central `errorHandler`.
- `utils/jwt.js` signs `{ sub, role }` tokens. **No verify helper and no auth middleware yet**:
  US-04 has the first protected endpoints.
- `utils/validate.js` `requireStrings()`; `config/db.js` turns on `sanitizeFilter`.
- Fixtures `createMechanic()` / `createCustomer()` insert straight into the collections.

## What will be added

**Red commit:** `test(vehicles): red - add failing tests for vehicle management (#6)`

- `tests/helpers/fixtures.js` (append): `vehicleData` defaults, `createVehicle()` (direct insert),
  and `tokenFor(doc)` (signs a JWT with the doc's id and role via `signAccessToken`).
- `tests/unit/vehicleService.test.js`: `createVehicle` / `updateVehicle`
  - creates with normalized fields (state and plate trimmed + uppercased) and the owner id.
  - unknown owner → 400; invalid owner id → 400.
  - duplicate `state` + `licensePlate` → 409, including case/whitespace variants (`abc 123 ` vs
    `ABC 123`); same plate in a different state is allowed.
  - validation: missing field, non-string text, state not in the 51-code list, year not an
    integer, year < 2005 or > current year → 400.
  - update: changes only the given fields, re-links owner, unknown vehicle → 404, update into an
    existing state+plate → 409, unknown field / empty body → 400.
- `tests/unit/authMiddleware.test.js`: `requireAuth` (missing/malformed/invalid/expired token →
  401, valid → `req.user = { id, role }`), `requireRole('mechanic')` (other role → 403).
- `tests/integration/vehicles.test.js`: for both endpoints
  - 401 without a token or with a bad token; 403 with a customer token; no document written.
  - 201 create returns the vehicle; 200 PATCH returns the updated vehicle; re-link owner works.
  - 409 duplicate state+plate; 400 validation; 404 unknown vehicle; 400 malformed vehicle id.
  - `$` keys: `{ owner: { $ne: null } }`, `{ $set: {...} }` → 400.

**Green commit:** `feat(vehicles): green - implement vehicle management (#6)`

- `utils/jwt.js`: `verifyAccessToken()`.
- `middleware/auth.js`: `requireAuth` (Bearer token in `Authorization`), `requireRole(role)`.
- `models/Vehicle.js`: fields per §7, `owner` ref Customer, compound unique index
  `{ state: 1, licensePlate: 1 }`, timestamps.
- `services/vehicleService.js`: validation + normalization, owner existence check, duplicate-key
  (E11000) → 409, `createVehicle`, `updateVehicle`.
- `controllers/vehicleController.js`, `routes/vehicleRoutes.js` mounted at `/api/vehicles` with
  `requireAuth, requireRole('mechanic')`.
- `utils/validate.js`: may gain a small helper (e.g. reject `$` keys / unknown keys).

## Decisions

Confirmed with user:

- Issue #6 created for US-04.
- `state`: trimmed + uppercased, must be one of the 50 state codes + DC.
- `licensePlate`: trimmed + uppercased; inner spaces and dashes kept as typed.
- `year`: integer, 2005 ≤ year ≤ current year (2005–2026 today).

Defaults chosen (smallest PRD-backed option; tell me to change any):

- All seven fields are required on create; `make`, `model`, `color` are non-empty strings.
- PATCH accepts any subset of the seven fields (at least one); unknown keys → 400.
- Unknown owner or malformed id → 400; unknown vehicle → 404; duplicate state+plate → 409.
- Response body: `{ vehicle: { id, make, model, year, color, state, licensePlate, owner } }`
  with `owner` as the customer id string.

## Out of scope

Mechanic GET/list/delete of vehicles (not in PRD §8), `GET /api/me/vehicles` (US-06), customer
creation (US-03), frontend vehicle screen.

## Verification

New tests fail on red for the right reason (missing module / 404 route); existing 35 tests stay
green. On green: `npm run lint`, `npm test`, `npm run test:coverage -w backend` with services
≥ 80%.
