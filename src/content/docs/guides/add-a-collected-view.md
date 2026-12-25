---
title: Add a collected view
description: Collect another PostgreSQL statistics view by adding one entry to the view list.
---

Because snapshots are stored as documents and the dashboard can show any view's columns, adding a view takes one change in one file. A new view gets its own dashboard tab with its full table; a summary with figures and charts, like the built-in sections have, is optional extra work.

## 1. Add the entry

Open `src/modules/collector/views.ts` and add an entry to `COLLECTED_VIEWS`. Views without a built-in section appear as tabs after the five built-in ones, in list order.

```ts
{
  name: "pg_stat_user_functions",
  label: "Functions",
  description: "How often each function is called and how long it takes",
  sql: `SELECT * FROM pg_stat_user_functions LIMIT ${MAX_ROWS_PER_VIEW}`,
},
```

| Field | Purpose |
| --- | --- |
| `name` | Stored as `snapshots.view_name`, and the section name in the URL. Keep it to 63 characters, the column's limit. |
| `label` | The tab name on the dashboard. Use plain language rather than the PostgreSQL name. |
| `description` | One sentence shown under the tabs and returned by `/api/views`. |
| `sql` | The query. Always keep `LIMIT ${MAX_ROWS_PER_VIEW}`, so a large view cannot bloat storage. |
| `availabilityCheck` | Optional. A query returning one boolean column named `available`. When it returns false, the view is skipped for that database. |

## 2. Restart

That is all. On the next cycle the view is collected and stored, `/api/views` offers it, and the dashboard shows a tab for it with the **All columns** table open. Columns missing from the label dictionary in `public/js/features/dashboard/labels.js` get a title-cased name; add entries there to give them readable names and explanations.

## 3. Keep it to one database

The dashboard only ever shows the selected database. If the view is server-wide, filter it in the query, the way `pg_stat_activity` filters on `datname = current_database()`. Views such as `pg_stat_user_functions` already describe only the connected database.

## Views that might not exist

Some views depend on an extension or a server version. You have two options.

**Declare an availability check** when you can test for the dependency cheaply. This is how `pg_stat_statements` avoids an error on servers without the extension:

```ts
{
  name: "pg_stat_statements",
  label: "Queries",
  description: "How often each query runs and how long it takes",
  sql: `SELECT * FROM pg_stat_statements WHERE dbid = (SELECT oid FROM pg_database WHERE datname = current_database()) ORDER BY calls DESC LIMIT ${MAX_ROWS_PER_VIEW}`,
  availabilityCheck:
    "SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_stat_statements') AS available",
},
```

**Rely on the skipped error codes.** If the query fails with "undefined table" (`42P01`), "insufficient privilege" (`42501`), "object not in prerequisite state" (`55000`), "feature not supported" (`0A000`) or "undefined function" (`42883`), the view is skipped quietly for that cycle. Any other error also skips the view but logs a warning.

## Things to keep in mind

- **Read-only.** Sessions are read-only, so a query that writes fails with `25006`. Collect views and functions that only read.
- **Time limit.** Each statement has 10 seconds. Avoid views that are expensive on large servers.
- **Every cycle, every database.** The query runs once per interval on every registered database. Five more rows per database per cycle is cheap; a heavy query is not.
- **Write your own SQL.** `sql` does not have to be `SELECT *`. You can pick columns or join views; the **All columns** table shows whatever comes back, in the order you selected it.
- **Removing a view** stops new snapshots of it and removes its tab. Existing snapshots stay in the table until retention deletes them, but `/api/snapshots` rejects view names that are no longer configured.
- **A full summary** (figures, charts and a short table) means adding a section to `src/modules/dashboard/service.ts`, as the five built-in sections do.
