# US-02 Customer Login: exploration summary and plan

## Context

US-02: a customer submits credentials for an account a mechanic created. Valid credentials give an
authenticated customer session. Invalid credentials don't. Customers can't create their own
accounts. PRD §8 endpoint: `POST /api/auth/customer/login` (public). PRD §7: Customer has a name,
contact information, and a login account (email, bcrypt password hash, role `customer`). It stores
no vehicle or repair arrays. This plan covers only the backend.

## What exists (from US-01)

- `routes/authRoutes.js` → `controllers/authController.js` → `services/authService.js` →
  `models/Mechanic.js`, mounted at `/api/auth`.
- `utils/validate.js` `requireStrings()` returns 400 for missing or non-string fields, which blocks
  `{ $ne: null }`. `config/db.js` turns on `sanitizeFilter`, and tests load it too.
- `utils/jwt.js` `signAccessToken({ sub, role })`. `AppError` and the central `errorHandler`.
- Test helpers: `testDb.js` (memory server) and `fixtures.js` (`createMechanic` inserts straight
  into the collection).
- There is no Customer model yet, and nothing creates customers. Creation belongs to US-03.

## What will be added

**Red commit:** `test(auth): red - add failing tests for customer login`

- `tests/helpers/fixtures.js`: add `customerCredentials` and `createCustomer()`, which inserts
  into `customers` the same way `createMechanic` does.
- `tests/unit/authService.test.js`: add a new `describe('authService.loginCustomer')` block. This
  appends to the file and leaves the existing tests unchanged.
  - Valid credentials return a JWT with `sub` = customer id and `role: 'customer'`.
  - The result includes `customer: { id, name }` and no password hash.
  - A wrong password and an unknown email both give the same 401 `Invalid email or password`.
  - A mechanic's credentials sent to customer login give a 401, so the roles don't cross.
- `tests/integration/customerLogin.test.js`:
  - 200 with `{ token, customer: { id, name } }`. The body never contains the password hash.
  - Wrong password → 401. Unknown email → the same 401 body.
  - Missing, empty, or non-string fields → 400 with no token.
  - `{ email: { $ne: null } }` → 400.
  - Mechanic credentials → 401. A customer's credentials sent to mechanic login → 401.
  - No self-registration: `POST /api/auth/customer/register` and `POST /api/customers` without a
    token are not 2xx, and no customer document gets created.

**Green commit:** `feat(auth): green - implement customer login`

- `models/Customer.js`: `name` (required), `email` (required, unique, lowercase, trimmed; it is both
  the login identifier and the contact information), `passwordHash` (`select: false`), and `role`
  fixed to `'customer'` and immutable. The model has no reference arrays.
- `services/authService.js`: `loginCustomer()`, which shares the find → bcrypt-compare → sign
  flow with `loginMechanic` through a small internal helper. The mechanic tests cover any change to
  the mechanic path.
- `controllers/authController.js`: `customerLogin`. `routes/authRoutes.js`:
  `POST /customer/login`.

## Out of scope

Customer creation and password setup (US-03 and PRD §12), auth and role-guard middleware (these
come with the first protected endpoint), `/api/me/*` (US-06), and the frontend login page.

## Decisions (confirmed with user)

- There is no GitHub issue yet, so commits carry no issue reference.
- Contact information is `email` only for now. More fields can come with US-03.
- Customers log in with email + password, the same as mechanics.

## Verification

`npm test -w backend` fails on the red commit and passes on green. `npm run lint` and
`npm run format:check` pass. Coverage for `authService` stays at or above 80%.
