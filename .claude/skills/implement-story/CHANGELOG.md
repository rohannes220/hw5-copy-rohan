# /implement-story changelog

`SKILL.md` is the live skill file (Claude Code only loads a file with that exact name) and is
identical to the latest version. Every version is also kept in `versions/`: `v1.md` (used for
Task 1, US-02) and `v2.md` (used for Task 2, US-04).

## v1 (`versions/v1.md`)

First version. Six steps: read the story, explore, plan, red commit, green commit, session log.

**Tested on:** Task 1, US-02 Customer login (issue #3), run locally in the Claude Code terminal
on branch `feature/us02-customer-login`. Log: `docs/sessions/2026-12-01-us02-customer-login.md`.
Screenshots: `docs/hw5-rohan/screenshots/task1-*.png`.

**What worked:**

- Followed red → green: red commit `c2ec2ea` (new tests failed: missing function, 404 route),
  green commit `0cd1cf4`. 35/35 backend tests, lint clean, 100% coverage on `authService`.
- Asked instead of guessing when the PRD was vague ("contact information" → email only).
- Didn't build customer account creation (PRD Open Question §12).
- Appended to existing test files without changing the mechanic tests.
- Noticed an out-of-scope problem (`Mechanic.assignedRepairs` contradicts PRD §7) and left it.

**What went wrong / what was missing:**

1. **No baseline check.** The first test run failed in every database suite, including the
   existing ones (in-memory MongoDB binary download/startup timeouts; in a cloud session the
   download was blocked by a proxy 403). v1 went straight to writing tests, so setup failures
   got mixed up with the expected red failures.
2. **Issue number came late, with no way to create one.** v1 only asked during planning. In the first (cloud)
   attempt one of the offered options was `#5`, which is a pull request, not an issue. The issue had to
   be created separately afterwards.
3. **No branch step.** v1 never created a branch; the user had to.
4. **Session log not committed.** v1 wrote the log after the green commit and then had to ask
   whether to commit it.
5. **No self-review before committing.** Nothing in v1 asked it to check its own diff before
   committing.
6. **Out-of-scope findings were luck, not a rule.** v1 happened to report the Mechanic model
   problem; nothing in the skill required it.

## v2 (`versions/v2.md`, same as `SKILL.md`)

| Problem seen in v1 run | Change in v2 |
| --- | --- |
| 1. Setup failures mixed up with red failures | New **Preflight**: run the baseline tests first; retry once with a longer timeout for the in-memory MongoDB, stop on a network block and name the host, never start red on a red baseline |
| 2. Issue number late, `#5` offered | Preflight asks for the issue first: use one, create one now, or go without; never reuse a PR number |
| 3. No branch | Preflight creates `feature/<issue#>-<us-id>-<topic>` and refuses to work on `master`; also checks for a clean tree |
| 4. Log not committed | Step 5 commits the log as its own `docs(sessions)` commit; the plan is committed too |
| 5. No self-review | Red and green both review `git diff --staged` (duplicated lines, debug code, tests passing for the wrong reason) before committing; green also checks coverage |
| 6. Out-of-scope findings by luck | The final report must list out-of-scope findings and never fix them on the branch |
| (prevention) Possible invented endpoints in US-04 | Plan step: endpoints exactly as PRD §8, no extra ones |
| (prevention) Missing auth tests on protected routes | Red step must cover 401 (no token) and 403 (wrong role) |

**Tested on:** Task 2, US-04 Manage vehicles (issue #6), run locally in the Claude Code terminal.
Log: `docs/sessions/2026-12-01-us04-manage-vehicles.md`.
Screenshots: `docs/hw5-rohan/screenshots/task2-*.png`.

**Result: did v2 fix the v1 problems?**

| v1 problem | What happened in the v2 run |
| --- | --- |
| 1. No baseline check | Preflight reported "tree clean, on master, baseline green (5 suites, 35 tests)" before any code. Earlier, the same check refused to start US-04 while the US-02 Customer model was unmerged. |
| 2. Issue number late | Asked first, with "Create issue now" recommended; it created issue #6 itself. |
| 3. No branch | Created `feature/6-us04-manage-vehicles` itself. |
| 4. Log not committed | Four commits: plan `be70e35`, red `0c0000c`, green `a4347fb`, log `ed0f7b9`. |
| 5. No self-review | The review caught a red test passing for the wrong reason ("unknown vehicle returns 404" passed because the route was missing); it now also checks the "Vehicle not found" message. It also found that the duplicate-plate rule depended on an index that might not exist yet and made the service wait for it. |
| 6. Out-of-scope findings by luck | Listed three and fixed none: `Mechanic.assignedRepairs` vs PRD §7, the error handler turning Mongoose cast/validation errors into 500s, and CLAUDE.md calling working commands "planned". |
| Invented endpoints | Only `POST /api/vehicles` and `PATCH /api/vehicles/:vehicleId`. |
| 401/403 tests | Both routes tested with no token (401) and a customer token (403). |

Numbers: 35 → 107 tests passing, lint and Prettier clean, services at 98.6% line coverage, new auth
middleware at 100%.

**Left for v3:**

- Preflight should also check that the story's dependencies are merged (it did this on its own
  for US-04; make it a rule).
- Optional finish step: push and open a PR with `Closes #<issue>` when the user asks, using the
  repo's PR format.
- After green, check the real database indexes with the MongoDB MCP server (unit tests use an
  in-memory database, so they can't prove the index exists in a real one).
