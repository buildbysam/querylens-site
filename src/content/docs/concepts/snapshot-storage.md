---
title: Snapshot storage
description: Why each snapshot is one JSON document, what that preserves, and how snapshots are read back.
---

A snapshot is the result of reading one view from one database at one moment. QueryLens stores it as a single row in the `snapshots` table: the database, the view name, the capture time, the number of rows, and the rows themselves as one JSON document.

## Why one document per view

The obvious alternative is a table per view with a column per field. QueryLens avoids that for three reasons:

- **Any view fits.** Adding a view to the collector needs no migration. The [add a collected view](/guides/add-a-collected-view/) guide is a single list entry.
- **Server versions differ.** `pg_stat_activity` and friends gain and lose columns between PostgreSQL releases. A document stores whatever the server returned.
- **Nothing is interpreted.** The collector does not decide which columns matter. It stores every column PostgreSQL reported for the registered database; the dashboard works out its figures when the data is read.

## Why `json` and not `jsonb`

The `payload` column is `json`. PostgreSQL's `jsonb` type reorders object keys, which would scramble the columns of every view. `json` stores the text as it was written, so the column order the view defines survives storage, the API and the table on screen.

The cost is that `json` cannot be indexed or queried as efficiently. QueryLens never queries inside a payload in SQL; it reads whole snapshots and works with the rows in the application, so the trade is free in practice.

## What a payload looks like

A payload is an array of row objects, one per row returned by the view. Here is a shortened row from `pg_stat_database`:

```json
[
  {
    "datid": 16384,
    "datname": "app_db",
    "numbackends": 3,
    "xact_commit": 120443,
    "xact_rollback": 12,
    "blks_read": 5521,
    "blks_hit": 9873310,
    "stats_reset": null
  }
]
```

Numbers and booleans become JSON numbers and booleans; timestamps, intervals, addresses and arrays keep PostgreSQL's text format. The exact rules are on the [collection cycle](/concepts/collection-cycle/#how-values-are-stored) page. Each payload holds at most 1,000 rows.

## Writing

Snapshots are append-only. The collector inserts one row per collected view per database per cycle, and nothing ever updates a snapshot. The only deletes are the optional retention cleanup described under [growth](#growth) and the cascade when a database is removed. All snapshots written during one visit to a database share the same `captured_at`, so a full set of views from one moment can always be put back together.

## Reading

Three read paths cover everything the interface needs. They live in `src/modules/snapshots`.

| Function | Used by | Returns |
| --- | --- | --- |
| `latestSnapshots(databaseId, view?)` | Dashboard, `GET /api/snapshots/latest` | The newest snapshot of each view, in configured view order, or of one view. |
| `recentSnapshots(databaseId, view, limit)` | `GET /api/snapshots` | The newest snapshots of one view, up to 20, newest first. |
| `snapshotHistory(databaseId, view, since, maxPoints)` | Dashboard charts | Snapshots since a moment, oldest first, thinned to evenly spaced captures. It reads ids first and payloads only for the captures it keeps, so a 24 hour chart never loads every snapshot. |

Every read path passes the rows through `scopeRows` in `src/modules/snapshots/scope.ts`. Snapshots from older versions of QueryLens hold every database on the server; `scopeRows` keeps only the registered database's rows, so old and new snapshots look the same to everything above it. The dashboard summaries in `src/modules/dashboard/service.ts` are built on these functions and never touch the table directly.

The index `snapshots_database_view_captured_idx` on `(database_id, view_name, captured_at DESC)` makes both lookups cheap regardless of how many snapshots have accumulated.

Reading never triggers a collection. The dashboard polls stored data; only the scheduler talks to monitored databases.

## Growth

Each registered database adds up to five snapshot rows per interval: with the default 60 seconds, that is 7,200 rows a day per database. The size of each row depends on the view. `pg_stat_activity` on a busy database or `pg_stat_statements` with many distinct statements are the largest.

Set `SNAPSHOT_RETENTION_DAYS` to keep only recent history. With a value above 0, the collector deletes snapshots older than that many days, at most once an hour, after a collection cycle. The cleanup only touches QueryLens's own `snapshots` table, never a monitored database, and a failed cleanup is logged without affecting collection. The default, 0, keeps every snapshot.

The dashboard reads at most 24 hours of history, so any retention of a day or more keeps it complete. You can also prune by hand; deleting snapshots older than a cutoff is safe because nothing refers to them:

```sql
DELETE FROM snapshots WHERE captured_at < now() - interval '30 days';
```

Deleting a registered database also deletes its snapshots through `ON DELETE CASCADE`.
