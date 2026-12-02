# 2026-12-01 — US-02 Customer login

## Goal

Build the backend for US-02 (customer login, `POST /api/auth/customer/login`) on
`feature/us02-customer-login` with red-green TDD, using the `/implement-story` skill (v1). There
is no GitHub issue yet, so the commits have no issue reference.

## Prompts used

1. `/implement-story US-02`
2. Plan approval, given through the clarifying-question dialog: no issue yet, contact information
   is email only, plan approved.

## Explore

- Reused the US-01 path: `authRoutes` → `authController` → `authService` → model. Also reused
  `requireStrings`, `signAccessToken`, `AppError`, the test DB helpers, and fixtures that insert
  documents straight into collections.
- There was no Customer model yet. Customer creation belongs to US-03, and how a new customer gets
  a password is still open (PRD §12), so the tests insert customers through fixtures.

## Plan

`docs/plans/us02-customer-login.md`. Decisions: email + password login (the same as mechanics) and
an email-only Customer model for now.

## What changed

- **Red** (`c2ec2ea`, `test(auth): red - add failing tests for customer login`):
  `createCustomer`/`customerCredentials` fixtures, a new `loginCustomer` describe block appended to
  `tests/unit/authService.test.js` (the mechanic tests are untouched), and a new
  `tests/integration/customerLogin.test.js`.
- **Green** (`0cd1cf4`, `feat(auth): green - implement customer login`): `models/Customer.js`
  (name, email, `passwordHash` with `select: false`, and an immutable `role: 'customer'`). It has no
  reference arrays, which follows PRD §7. In `authService`, the shared find/compare/sign logic moved
  into an internal `authenticate(Model, credentials)` helper. `loginCustomer` returns
  `{ token, customer: { id, name } }`. Also added the `customerLogin` controller and the
  `POST /customer/login` route.

## Test results

- Red: 11 failures in the new tests (a missing `loginCustomer` export and 404s on the route). All
  existing tests passed. Three new tests passed from the start because they are regression guards:
  no self-registration route exists, and the mechanic endpoint already rejects customer
  credentials.
- Green: 35/35 backend tests pass. The frontend has 1/1. `authService.js` and `Customer.js` have
  100% coverage. Lint and Prettier are clean.

## Problems

- On the first full run, every memory-server suite failed, including the existing ones. The
  mechanic suite passed when run alone, and the next full run was clean. This is most likely a
  slow first parallel start of mongodb-memory-server, not a code problem. Watch for it in CI.
- `gh issue list` returned nothing, so no issue is linked yet. Create one before opening the PR
  (`Closes #`).
- Noticed but not changed: `Mechanic.assignedRepairs` is a reference array, which PRD §7 now rules
  out. It's a US-01 leftover to fix in its own change.
- The MongoDB MCP server failed to connect this session. It wasn't needed.
