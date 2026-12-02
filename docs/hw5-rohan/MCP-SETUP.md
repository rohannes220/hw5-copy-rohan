# MCP setup: MongoDB MCP server

## What it is and why

The [MongoDB MCP server](https://github.com/mongodb-js/mongodb-mcp-server) (`mongodb-mcp-server`)
lets Claude Code connect to a MongoDB database and list its collections and indexes, read
schemas, and run `find`, `count` and `aggregate` queries.

AutoTrack stores all its data in MongoDB through Mongoose. The backend tests use an in-memory
MongoDB (`mongodb-memory-server`) that is thrown away after each run, so neither the tests nor
reading the code can show what the **real** database looks like. With this server, Claude can
check the real database against the PRD.

The team's P3 project already uses the Playwright MCP server, so for this individual HW5 I used a
different one, as the instructor asked.

**Safety:** the server runs with `--readOnly`, so Claude can read but not insert, update or drop
data. It points at a **local development database in Docker only**
(`mongodb://localhost:27017/autotrack`, the same URI as `backend/.env.example`). It has no
password and is never a shared or production database, so nothing secret is in `.mcp.json`.

## Setup (how to reproduce)

Requirements: Node 20+, Docker Desktop, Claude Code, this repository.

1. Start a local MongoDB:

   ```bash
   docker run -d --name autotrack-mongo -p 27017:27017 mongo:7
   ```

2. **From the repository root** (not your home folder: see Problems below), add the server at
   project scope. This writes `.mcp.json`, which is committed:

   ```bash
   cd hw5-copy-rohan
   claude mcp add mongodb --scope project -e MDB_MCP_CONNECTION_STRING=mongodb://localhost:27017/autotrack -- npx -y mongodb-mcp-server@latest --readOnly
   ```

3. Check it:

   ```bash
   claude mcp list
   ```

   Screenshot: [`screenshots/task3-01-mcp-list.png`](screenshots/task3-01-mcp-list.png)

4. Start the backend once against that database, so Mongoose creates the collections and the
   indexes declared in the models:

   ```bash
   [ -f backend/.env ] || cp backend/.env.example backend/.env
   npm run dev -w backend
   ```

5. Start `claude` in the repository, approve the project MCP server when asked, and run `/mcp`.
   It shows `Project MCPs (…/hw5-copy-rohan/.mcp.json)` and `✔ mongodb  20 tools`.

   Screenshot: [`screenshots/task3-02-mcp-connected.png`](screenshots/task3-02-mcp-connected.png)

Resulting `.mcp.json`:

```json
{
  "mcpServers": {
    "mongodb": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "mongodb-mcp-server@latest", "--readOnly"],
      "env": { "MDB_MCP_CONNECTION_STRING": "mongodb://localhost:27017/autotrack" }
    }
  }
}
```

## Demo task: check the real database against PRD §7

Done after the `/implement-story` skill had built US-02 (Customer) and US-04 (Vehicle) and both
were merged to `master`.

**Prompt used:**

```text
Use the mongodb MCP server on the autotrack database. List the collections and the indexes on
each. Check them against docs/PRD.md §7: mechanic and customer emails must be unique, and
vehicles must have a unique compound index on state + licensePlate. Report anything missing or
different, and don't change the database.
```

**What happened:**

1. Claude called the MongoDB MCP tools 4 times; 3 calls failed. The server's
   `collection-indexes` tool also lists Atlas Search indexes, and on a local (non-Atlas) MongoDB
   that fails with "`$listSearchIndexes` stage is only allowed on MongoDB Atlas".
2. Claude worked around it without changing anything: it ran a read-only `$indexStats`
   aggregation through the same MCP server (3 more calls), which returns each index's spec.
3. It found three collections, `vehicles`, `customers` and `mechanics`, and compared each index
   with PRD §7:

| Collection | Indexes found | PRD §7 requirement | Result |
| --- | --- | --- | --- |
| mechanics | `_id_`; `email_1 { email: 1 }`, unique | Unique email | ✅ Matches |
| customers | `_id_`; `email_1 { email: 1 }`, unique | Unique email | ✅ Matches |
| vehicles | `_id_`; `state_1_licensePlate_1 { state: 1, licensePlate: 1 }`, unique | Unique compound index on state + licensePlate | ✅ Matches |

4. **Missing:** there is no `repairs` collection, so there is no unique index on `repairNumber`
   yet, which PRD §7 requires. That is expected: US-05 (Manage repairs) is not built. When the
   Repair model declares `repairNumber` with `unique: true`, Mongoose will create the index.
5. **Notes:** MongoDB email indexes are case-sensitive, so `Bob@x.com` and `bob@x.com` would be
   different keys unless the app lowercases them. Claude flagged that it didn't check the schema
   for this. (Checked afterwards in the code: both `Mechanic` and `Customer` declare `email` with
   `lowercase: true`, so the app does lowercase them.) It also noted that `background: true` on
   the indexes is an old Mongoose option that current MongoDB ignores.
6. No data was changed: the server was read-only and every call was a read.

Screenshot: [`screenshots/task3-03-mcp-demo.png`](screenshots/task3-03-mcp-demo.png)

## What it enables

- **Checking the real database, not just the code.** The US-04 tests prove the duplicate-plate
  rule in an in-memory database. The MCP check proved that the unique `state + licensePlate`
  index actually exists in a real MongoDB after the app starts.
- **Checking the data model against the PRD in one prompt.** Claude read PRD §7 and the live
  indexes and produced a pass/fail table, which also showed the next gap (`repairs` /
  `repairNumber` for US-05).
- **Safe exploration.** With `--readOnly`, Claude can look at the database freely without any
  risk of changing data.

## Problems and notes

- **Ran `claude mcp add` from the home folder first.** It wrote `/Users/<me>/.mcp.json` instead of
  the repo's file, and `/mcp` showed `Project MCPs (/Users/<me>/.mcp.json)`. Fix: `claude mcp
  remove mongodb --scope project` in the home folder, then run the add command from the repo
  root. `--scope project` means "the folder you are in".
- **The `collection-indexes` tool fails on non-Atlas MongoDB** (`$listSearchIndexes` is
  Atlas-only). Claude fell back to a read-only `$indexStats` aggregation.
- **Collections only exist after the backend has run once**, because Mongoose creates collections
  and indexes when the models load.
