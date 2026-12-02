---
name: implement-story
description: Implement one AutoTrack user story from docs/PRD.md (e.g. US-04) using TDD - preflight (issue, branch, green baseline), plan, failing tests (red commit), implementation (green commit), committed session log. Use when asked to build, implement or start a user story by its US-id.
argument-hint: <US-id> [issue#]
disable-model-invocation: true
---

# /implement-story (v2)

Implement the user story `$ARGUMENTS` from `docs/PRD.md`, backend first, with TDD.
Changes from v1 are listed in `CHANGELOG.md` next to this file.

## 0. Preflight (before any code)

Do all of this first and report the results in one short message.

1. **Story.** Find the story in `docs/PRD.md` and read its rows in §7 Data Model and §8 API
   Endpoints. If it is not in the PRD, stop. If it depends on an Open Question (§12), stop and
   ask.
2. **Issue.** If no issue number was given, ask once, with three choices: use an existing
   number, create a GitHub issue now (title `US-xx <story name>`, body = the acceptance
   criteria), or continue without one. Never reuse a pull request number as an issue number.
3. **Branch.** If on `master`/`main`, create `feature/<issue#>-<us-id>-<topic>` (or
   `feature/<us-id>-<topic>` without an issue). Never work on `master`.
4. **Clean tree.** `git status` must be clean. If not, stop and ask.
5. **Green baseline.** Run `npm test -w backend` before changing anything.
   - If it fails with a timeout in `connectTestDb` / `MongoMemoryServer` (the in-memory MongoDB
     binary downloading or starting), rerun once with `-- --testTimeout=180000`.
   - If it fails with a network error (e.g. 403 from a proxy for `fastdl.mongodb.org`), stop and
     tell the user which host must be allowed.
   - If it still fails, stop and report. Never start the red step on a red baseline: you could
     not tell your new failures from existing ones.

## 1. Explore

Read the code the story builds on (routes, controllers, services, models, tests, fixtures) and
reuse existing patterns, such as the US-01 mechanic login. Note any PRD detail the story needs
that the PRD does not spell out (e.g. which fields "contact information" means).

## 2. Plan (wait for approval)

Write `docs/plans/<us-id>-<topic>.md`: what exists, what will be added, the test list, and the
choices you need. Ask the user about every gap instead of guessing, offering the smallest
PRD-backed option first. List endpoints exactly as in PRD §8: don't add endpoints the PRD does
not list. Commit the plan (`docs(plan): plan <story> (#<issue>)`) after approval.

## 3. Red

Write failing tests only: Jest unit tests in `backend/tests/unit/`, Supertest integration tests
in `backend/tests/integration/`, shared fixtures in `backend/tests/helpers/fixtures.js`. Add to
existing test files only by appending new `describe` blocks; never change existing tests.
Cover the role and ownership boundaries (401 without a token, 403 for the wrong role) and the
PRD constraints of the story.

Run `npm test -w backend`. Show that the **new** tests fail for the right reason (missing
function, 404 route, missing validation) and that the **existing** tests still pass. Then:

- Review your own diff (`git diff --staged`) for duplicated lines, leftover debug code and
  tests that pass for the wrong reason.
- `npm run lint`, then commit: `test(<scope>): red - add failing tests for <story> (#<issue>)`.

## 4. Green

Implement the smallest code that passes, following routes -> controllers -> services -> models.
Validate input on the server and reject `$` keys. Then run `npm run lint`, `npm test` and
`npm run test:coverage -w backend` (services must stay at 80% or more). Review the diff again,
then commit: `feat(<scope>): green - implement <story> (#<issue>)`.

## 5. Log and report

1. Write `docs/sessions/YYYY-MM-DD-<us-id>-<topic>.md` (goal, prompts used, what changed, test
   results, problems) and **commit it**: `docs(sessions): log <story> session (#<issue>)`.
2. Final report: the commits, the test and coverage numbers, decisions you made with the user,
   and **out-of-scope findings**: problems you noticed outside the story. List them; never fix
   them in this branch.

## Constraints

- Follow `CLAUDE.md`. Never invent features: build only what the story asks for.
- Don't modify existing tests (a partner's or your own earlier ones) to make code pass.
- Never read `.env` files. Use `.env.example`.
- Don't push and don't open a pull request unless the user asks.
