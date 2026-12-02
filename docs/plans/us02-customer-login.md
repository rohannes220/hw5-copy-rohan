# US-02 Customer Login: exploration summary and plan

## Context
US-02: a customer submits credentials for an account a mechanic created; valid ones give an
authenticated customer session, invalid ones don't, and customers cannot create their own
accounts. PRD §8 endpoint: `POST /api/auth/customer/login` (public). PRD §7 Customer: name,
vehicles (refs Vehicle), repairs (refs Repair), login account (email, bcrypt password hash, role
`customer`). This plan covers the backend only, mirroring US-01.

## What exists (from US-01)
- `routes/authRoutes.js` (`POST /mechanic/login`) → `controllers/authController.js`
  (`requireStrings(req.body, ['email', 'password'])`) → `services/authService.js`
  (`loginMechanic`: lookup with `.select('+passwordHash')`, `bcrypt.compare`, one 401 message
  for unknown email and wrong password) → `models/Mechanic.js`.
- `utils/jwt.js` `signAccessToken({ sub, role })`, `utils/validate.js`, `utils/AppError.js`,
  central `middleware/errorHandler.js` (`{ error: { message } }`).
- `config/db.js` turns on `sanitizeFilter`; `tests/helpers/testDb.js` connects through it.
- `tests/helpers/fixtures.js`: `createMechanic` inserts into the raw collection so fixtures don't
  depend on the model under test.
- No `Customer` model yet.

## What will be added
**Red commit** — `test(auth): red - add failing tests for customer login`
- `tests/helpers/fixtures.js`: add `customerCredentials` and `createCustomer()` (raw `customers`
  collection insert, bcrypt cost 4, `role: 'customer'`, empty `vehicles`/`repairs`). Existing
  mechanic fixtures unchanged.
- `tests/unit/customerAuthService.test.js` (`loginCustomer`):
  - valid credentials → JWT with `sub` = customer id and `role: 'customer'`
  - returns `customer: { id, name }` only (no password hash)
  - wrong password → 401 `Invalid email or password`
  - unknown email → same 401
  - a **mechanic's** credentials → same 401 (separate account types; no cross-login)
- `tests/integration/customerLogin.test.js` (Supertest, memory DB):
  - 200 + `{ token, customer: { id, name } }`; body never contains `passwordHash` or the hash
  - wrong password / unknown email / mechanic credentials → 401, identical body, no token
  - missing email, missing password, empty body, non-string password → 400, no token
  - `{ email: { $ne: null } }` → 400
  - mechanic credentials sent to `/api/auth/mechanic/login` still work and customer credentials
    there get 401 (role separation in both directions)
  - no self-registration: `POST /api/auth/customer/register` → 404 and no customer document is
    created (a guard test; it already passes on the red commit)

**Green commit** — `feat(auth): green - implement customer login`
- `models/Customer.js`: `name` (required), `email` (required, unique, lowercase, trimmed),
  `passwordHash` (required, `select: false`), `role` enum `['customer']` default, immutable,
  `vehicles: [ObjectId ref Vehicle]`, `repairs: [ObjectId ref Repair]`, timestamps.
- `services/authService.js`: add `loginCustomer({ email, password })`, same shape as
  `loginMechanic`, returning `{ token, customer: { id, name } }`.
- `controllers/authController.js`: `customerLogin`; `routes/authRoutes.js`:
  `router.post('/customer/login', customerLogin)`.
- No registration route is added (that is what the self-registration test checks).

**Refactor (optional)**: if the two login functions are near-identical, extract a shared
`loginWithPassword(Model, …)` helper. No behavior change.

## Out of scope
Customer creation by a mechanic (US-03, and the temporary-password question in PRD §12), the
auth / role-guard middleware (comes with the first protected endpoint), `/api/me/*`, seeding, and
the frontend Customer login page.

## Decisions (confirmed with user)
1. No GitHub issue exists for US-02; commit messages omit the `(#N)` suffix.
2. `loginCustomer` mirrors `loginMechanic` exactly. The unknown-email timing side channel noted
   in the US-01 log stays a follow-up for both logins.
3. The sandbox blocked `fastdl.mongodb.org`, so mongodb-memory-server could not download MongoDB.
   The host was added to the cloud environment's allowlist (user-approved) before testing.

## Verification
- Red: `npm test -w backend` — new tests fail (module not found / 404), existing tests pass.
- Green: `npm run lint`, `npm run format:check`, `npm test`; `authService.js` coverage ≥ 80%.
