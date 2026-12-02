# /implement-story changelog

`SKILL.md` is always the current version. Older versions are kept in `versions/`.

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

## v2 (`SKILL.md`)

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

**Tested on:** Task 2, US-04 Manage vehicles. Log: `docs/sessions/<date>-us04-manage-vehicles.md`

**Result:** <fill in after Task 2: did the v2 changes fix the v1 problems? Anything left for v3?>
