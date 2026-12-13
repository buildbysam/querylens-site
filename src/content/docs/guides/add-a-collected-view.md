---
title: Add a collected view
description: Collect another PostgreSQL statistics view by adding one entry to the view list.
---

Because snapshots are stored as documents and the viewer derives its columns from the data, adding a view takes one change in one file.

## 1. Add the entry

Open `src/modules/collector/views.ts` and add an entry to `COLLECTED_VIEWS`. Its position in the list is its position in the viewer's segmented control.

```ts
{
  name: "pg_stat_bgwriter",
  description: "Background writer statistics",
  sql: `SELECT * FROM pg_stat_bgwriter LIMIT ${MAX_ROWS_PER_VIEW}`,
},
```

| Field | Purpose |
| --- | --- |
| `name` | Stored as `snapshots.view_name` and shown as the label. Keep it to 63 characters, the column's limit. |
| `description` | A short description returned by `/api/views`. |
| `sql` | The query. Always keep `LIMIT ${MAX_ROWS_PER_VIEW}`, so a large view cannot bloat storage. |
| `availabilityCheck` | Optional. A query returning one boolean column named `available`. When it returns false, the view is skipped for that database. |

## 2. Restart

That is all. On the next cycle the view is collected and stored, `/api/views` offers it, and `/app/snapshots` displays it with columns taken from the rows.

## Views that might not exist

Some views depend on an extension or a server version. You have two options.

**Declare an availability check** when you can test for the dependency cheaply. This is how `pg_stat_statements` avoids an error on servers without the extension:

```ts
{
  name: "pg_stat_statements",
  description: "Statement statistics",
  sql: `SELECT * FROM pg_stat_statements LIMIT ${MAX_ROWS_PER_VIEW}`,
  availabilityCheck:
    "SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_stat_statements') AS available",
},
```

**Rely on the skipped error codes.** If the query fails with "undefined table" (`42P01`), "insufficient privilege" (`42501`), "object not in prerequisite state" (`55000`), "feature not supported" (`0A000`) or "undefined function" (`42883`), the view is skipped quietly for that cycle. Any other error also skips the view but logs a warning.

## Things to keep in mind

- **Read-only.** Sessions are read-only, so a query that writes fails with `25006`. Collect views and functions that only read.
- **Time limit.** Each statement has 10 seconds. Avoid views that are expensive on large servers.
- **Every cycle, every database.** The query runs once per interval on every registered database. Five more rows per database per cycle is cheap; a heavy query is not.
- **Write your own SQL.** `sql` does not have to be `SELECT *`. You can pick columns or join views; the viewer shows whatever comes back, in the order you selected it.
- **Removing a view** stops new snapshots of it. Existing snapshots stay in the table, but `/api/snapshots` rejects view names that are no longer configured.
