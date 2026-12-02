---
name: implement-story
description: Implement one AutoTrack user story from docs/PRD.md (e.g. US-02) using TDD - plan, failing tests (red commit), implementation (green commit), then a session log. Use when asked to build, implement or start a user story by its US-id.
argument-hint: <US-id> [issue#]
disable-model-invocation: true
---

# /implement-story (v1)

Implement the user story `$ARGUMENTS` from `docs/PRD.md`, backend first, with TDD.

## Steps

1. **Read the story.** Open `docs/PRD.md` and find the story (e.g. `US-02`). Also read the
   matching rows in §7 Data Model and §8 API Endpoints. If the story is not in the PRD, stop
   and say so.
2. **Explore.** Look at the existing code that the story builds on (routes, controllers,
   services, models, tests). Reuse existing patterns, such as the US-01 mechanic login.
3. **Plan.** Write a short plan to `docs/plans/<us-id>-<topic>.md`: what exists, what will be
   added, the tests, and any open questions. Show the plan and wait for approval.
4. **Red.** Write failing tests only (Jest unit tests in `backend/tests/unit/`, Supertest
   integration tests in `backend/tests/integration/`). Run `npm test -w backend` and show that
   they fail. Commit: `test(<scope>): red - add failing tests for <story> (#<issue>)`.
5. **Green.** Implement the smallest code that makes the tests pass, following
   routes -> controllers -> services -> models. Run `npm run lint` and `npm test`.
   Commit: `feat(<scope>): green - implement <story> (#<issue>)`.
6. **Log.** Write `docs/sessions/YYYY-MM-DD-<us-id>-<topic>.md` with the goal, prompts used,
   what changed, test results and problems.

## Constraints

- Follow `CLAUDE.md`. Never invent features: build only what the story asks for.
- Don't modify a partner's existing tests to make code pass.
- Never read `.env` files. Use `.env.example`.
- Don't push.
