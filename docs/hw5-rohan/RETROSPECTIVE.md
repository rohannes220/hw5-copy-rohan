# HW5 Retrospective (Rohan)

HW5 was done on `hw5-copy-rohan`, my individual copy of our P3 project AutoTrack (a repair-shop
tracker: Node/Express, MongoDB/Mongoose, JWT). I built one custom skill, `/implement-story`,
used it on two real user stories (US-02 Customer login with v1, US-04 Manage vehicles with v2),
and connected the MongoDB MCP server.

## 1. How did the custom skill change my workflow? What tasks became easier?

Before the skill, starting a user story meant typing the same long prompt every time: "read the
story in the PRD, don't invent features, write failing tests first and commit them, then
implement, run lint and tests, use our commit format, write a session log." I often forgot a
piece. Our `CLAUDE.md` already had the rules, but nothing made Claude follow them **in order**.

`/implement-story US-04` now does the whole TDD workflow from one command. The easiest gains:

- **TDD order is automatic.** Both runs produced a separate red commit (new tests failing for the
  right reason) and a green commit. US-02: 35 tests passing, 100% coverage on `authService`.
  US-04: 35 → 107 tests passing, 98.6% coverage on services.
- **It asks instead of guessing.** The PRD says a customer has "contact information" but not which
  fields. v1 stopped and asked, and I chose email only. For US-04 it asked how strictly to
  validate state codes, how to normalize plates, and the year range (I chose 2005 to the current
  year). It stayed out of customer account creation, which depends on an unresolved PRD
  question.
- **Docs come for free.** Every run leaves a plan in `docs/plans/` and a session log in
  `docs/sessions/`, which our course requires.

**v1 → v2.** v1 worked but had six problems in the US-02 run (details in
`.claude/skills/implement-story/CHANGELOG.md`). The biggest: it never checked that the existing
tests passed before starting. The in-memory MongoDB test binary timed out on the first run (and
was blocked by a proxy in a cloud session), so setup failures got mixed up with the expected red
failures. The issue number also came late (once it even offered `#5`, which was a PR), it didn't
create a branch, and it didn't commit the session log.

v2 added a **preflight** step: ask for or create the issue, create the branch, check the tree is
clean, and get a green baseline before any code. It also adds a self-review before each commit,
required 401/403 tests, and a rule to list out-of-scope findings without fixing them. In the
US-04 run every v1 problem was fixed: it created issue #6 and branch
`feature/6-us04-manage-vehicles` itself, reported "baseline green (35 tests)" before writing
code, and committed the plan, red, green and log separately. It also refused to start US-04 while
the US-02 Customer model was still unmerged. The self-review rule caught a real bug in its own
tests: an "unknown vehicle returns 404" test passed during red only because the route didn't
exist yet, so it tightened the test to check the error message.

**Lesson:** the first version of a skill should be short. Running it on a real task showed me
exactly what was missing, which I couldn't have predicted while writing it.

## 2. What did MCP integration enable that wasn't possible before?

I used the **MongoDB MCP server** in read-only mode against a local Docker MongoDB. (My teammate
uses the Playwright MCP for P3, so I picked a different one, as the professor asked.)

Our tests run on an in-memory MongoDB that is thrown away after each run. So before MCP, Claude
could read our Mongoose models and tests, but couldn't see the **real** database. With MCP, one
prompt made Claude list the live collections and indexes and compare them with PRD §7. It
confirmed that the unique email indexes on `mechanics` and `customers` and the unique compound
`state + licensePlate` index on `vehicles` really exist. It also found the next gap: there is no
`repairs` collection, so no unique `repairNumber` index yet, because US-05 isn't built.

It also showed how Claude handles a broken tool. The server's `collection-indexes` tool failed on
a local (non-Atlas) MongoDB with "`$listSearchIndexes` is only allowed on MongoDB Atlas". Claude
switched to a read-only `$indexStats` aggregation through the same server and finished the check
without changing any data.

**Limits:** setup was the hard part. I first ran `claude mcp add --scope project` from my home
folder, so it wrote `~/.mcp.json` instead of the repo's file. The collections only exist after the
backend has run once. And one of the server's tools doesn't work outside Atlas.

## 3. What would I build next?

- **Skill v3:** make "dependencies merged" an explicit preflight rule (v2 did it on its own), add
  an optional finish step that pushes and opens a PR with `Closes #<issue>`, and use the MongoDB
  MCP after green to check that the story's indexes exist in a real database.
- **Hooks:** a `PreToolUse` hook that blocks `git commit` unless `npm run lint` and `npm test`
  pass, so "run lint and tests before committing" is enforced, not just asked for.
- **Sub-agent:** a read-only reviewer sub-agent that checks each diff against `CLAUDE.md` and the
  PRD (invented endpoints, missing 401/403 tests, changed partner tests) before the green commit.
- **More skills:** `/log-session` to write session logs for any task, and `/fix-finding` to turn
  the out-of-scope findings from each run (such as `Mechanic.assignedRepairs` contradicting PRD
  §7) into issues.
