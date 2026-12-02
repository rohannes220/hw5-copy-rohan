# MCP setup: MongoDB MCP server

## What it is and why

The [MongoDB MCP server](https://github.com/mongodb-js/mongodb-mcp-server) lets Claude Code
connect to a MongoDB database and list databases, collections and indexes, read a
collection's schema, and run `find`, `count` and `aggregate` queries.

AutoTrack stores everything in MongoDB through Mongoose, so this lets Claude check the real
database instead of only the code and the in-memory test database. For example, it can confirm
that the unique indexes from the PRD exist and that passwords are stored as bcrypt hashes.

(The Playwright MCP is used by the team for P3, so this HW5 uses a different server, as the
instructor asked.)

**Safety:** the server runs with `--readOnly`, so Claude can read but not insert, update or drop
anything. It points at a **local development database only**, never a shared or production
one. No real connection string is committed: `.mcp.json` reads `MDB_MCP_CONNECTION_STRING` from
your shell and falls back to the local URI from `backend/.env.example`.

## Setup (how to reproduce)

Requirements: Node 20+, Docker (or a local MongoDB install), Claude Code, this repository.

1. Start a local MongoDB:

   ```bash
   docker run -d --name autotrack-mongo -p 27017:27017 mongo:7
   ```

2. Add the MCP server at project scope (this writes `.mcp.json`, which is committed):

   ```bash
   claude mcp add mongodb --scope project -e MDB_MCP_CONNECTION_STRING=mongodb://localhost:27017/autotrack -- npx -y mongodb-mcp-server@latest --readOnly
   ```

3. Check that it is registered:

   ```bash
   claude mcp list
   ```

4. Start Claude Code in the repo, approve the project MCP server when asked, and run `/mcp`.
   `mongodb` should show as connected.

Paste your real `claude mcp list` output and a `/mcp` screenshot here:

```text
<claude mcp list output>
```

## Demo task

**Task:** after the skill has built US-02 (Customer) and US-04 (Vehicle), start the backend
against the local database (`npm run dev -w backend`, with `MONGODB_URI` pointing at it) so
Mongoose creates the collections and indexes. Then ask Claude to use the MongoDB MCP to check
that the database matches the PRD (§7 Data Model).

**Prompt used:**

```text
Use the mongodb MCP server on the autotrack database. List the collections and the indexes on
each. Check them against docs/PRD.md §7: mechanic and customer emails must be unique, and
vehicles must have a unique compound index on state + licensePlate. Report anything missing
or different, and don't change the database.
```

**What happened:** <which MCP tools Claude called (names as shown in the session), what it found, and
anything that didn't match the PRD>

**Evidence:** `screenshots/mcp-*.png`, session log `docs/sessions/<date>-mcp-mongodb.md`

## What it enables

- <what Claude could check in the real database that tests and code reading couldn't show>
- <...>

## Problems and notes

- <anything that broke during setup or the demo, and how you fixed it>
