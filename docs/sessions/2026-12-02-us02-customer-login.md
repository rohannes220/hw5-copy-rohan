# 2026-12-02 — US-02 Customer login

## Goal

Implement the backend for US-02 (customer login, `POST /api/auth/customer/login`) on
`docs/hw5-rohan-skill-mcp` with red-green TDD, using the `/implement-story` skill (v1). No GitHub
issue exists for US-02 in this repo, so commits have no `(#N)` suffix.

## Prompts used

1. `/implement-story US-02`
2. Answers to the plan questions: "No issue number", "Mirror US-01", "Approve, do both".

## Explore

Read US-02 and the Customer rows of PRD §7 and §8, then the US-01 code and tests: `authRoutes` →
`authController` (`requireStrings`) → `authService.loginMechanic` → `models/Mechanic.js`, plus
`utils/jwt.js`, the error handler, `tests/helpers/fixtures.js` and the US-01 plan and session log.
No `Customer` model existed.

## Plan

Saved to `docs/plans/us02-customer-login.md` (committed as `docs(plan): plan customer login`).

| Question | Answer |
| --- | --- |
| GitHub issue number? | None; omit the suffix |
| Fix the unknown-email timing side channel (from the US-01 log) in `loginCustomer`? | No. Mirror US-01 and fix both logins in a follow-up |
| Approve the plan? | Yes, do red and green |

## What changed

- `test(auth): red - add failing tests for customer login`
  - `tests/helpers/fixtures.js`: `customerCredentials` and `createCustomer()` (raw collection
    insert, like `createMechanic`). Mechanic fixtures unchanged.
  - `tests/unit/customerAuthService.test.js`: 5 tests (JWT `sub`/`role`, profile without hash,
    wrong password, unknown email, mechanic credentials all rejected with the same 401).
  - `tests/integration/customerLogin.test.js`: 12 tests (200 + profile, no hash leak, 401 cases,
    mechanic credentials rejected on the customer route and customer credentials rejected on the
    mechanic route, four 400 validation cases, `$ne` injection → 400, no self-registration route).
- `feat(auth): green - implement customer login`
  - `models/Customer.js`: name, email (unique, lowercase), `passwordHash` (`select: false`), role
    fixed to `customer`, `vehicles` and `repairs` refs.
  - `services/authService.js`: `loginCustomer` returns `{ token, customer: { id, name } }`.
  - `controllers/authController.js`: `customerLogin`. `routes/authRoutes.js`:
    `POST /customer/login`.
- No refactor commit. The two login functions are similar, but two copies aren't worth a shared
  helper yet.

## Test results

- **Baseline** (before any change): all DB-backed suites failed. mongodb-memory-server could not
  download MongoDB because the sandbox proxy returned 403 for `fastdl.mongodb.org`. After the user
  approved adding that host to the cloud environment allowlist, the baseline was 15/15.
- **Red** (`npm test -w backend`): unit suite failed with `does not provide an export named
  'loginCustomer'`. 10 integration tests failed with `Received: 404`. 17 passed: the 15 existing
  tests and two guard tests that pass by design (customer credentials on the mechanic route → 401;
  `/api/auth/customer/register` → 404).
- **Green**: `npm run lint` and `npx prettier --check .` clean. Backend 6 suites, 32/32 passed.
  Frontend 1/1. Coverage: `authService.js` 100%, `Customer.js` 100%.

## Problems

- **Blocked test download:** see the baseline result above. The first run right after the
  allowlist change still reported failures; an immediate rerun passed.
- **Lockfile churn:** `npm install` removed 14 lines from `package-lock.json`. The change was
  reverted because it is unrelated to US-02.
- **Known follow-up (carried from US-01):** both `loginMechanic` and `loginCustomer` skip
  `bcrypt.compare` for an unknown email, so they respond faster than for a wrong password.
