# MCP setup: Playwright MCP

## What it is and why

The [Playwright MCP server](https://github.com/microsoft/playwright-mcp) lets Claude Code open
a real browser, click, type, read the page and take screenshots. For AutoTrack this means
Claude can check a feature in the running app (for example the login page), not only in unit
tests, and turn what it did into a Playwright E2E test in `e2e/`.

## Setup (how to reproduce)

Requirements: Node 20+, Claude Code installed, this repository cloned.

1. From the repository root, add the server at project scope (this writes `.mcp.json`, which
   is committed):

   ```bash
   claude mcp add playwright --scope project -- npx @playwright/mcp@latest
   ```

2. Check that it is registered:

   ```bash
   claude mcp list
   ```

3. Start Claude Code in the repo, approve the project MCP server when asked, and run `/mcp`.
   `playwright` should show as connected.

Paste your real `claude mcp list` output and a `/mcp` screenshot here:

```text
<claude mcp list output>
```

## Demo task

**Task:** <e.g. "Start the app, open the mechanic login page, log in with a seeded mechanic,
try a wrong password, take screenshots, and write e2e/mechanic-login.spec.js for the flow.">

**Prompt used:**

```text
<your prompt>
```

**What happened:** <steps Claude took with the browser tools, what it found, what it produced>

**Evidence:** `screenshots/mcp-*.png`, session log `docs/sessions/<date>-mcp-playwright.md`

## What it enables

- <what Claude could do with the browser that it could not do before>
- <...>

## Problems and notes

- <anything that broke during setup or the demo, and how you fixed it>
