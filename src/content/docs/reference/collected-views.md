---
title: Collected views
description: The PostgreSQL statistics views QueryLens collects, the exact queries and when each is available.
---

The collector reads these views from every registered database on every cycle. They are defined in `COLLECTED_VIEWS` in `src/modules/collector/views.ts`, in the order the snapshot viewer shows them.

| View | Shows | Query | Available |
| --- | --- | --- | --- |
| `pg_stat_database` | Database statistics | `SELECT * FROM pg_stat_database LIMIT 1000` | Always |
| `pg_stat_activity` | Session activity | `SELECT * FROM pg_stat_activity WHERE pid <> pg_backend_pid() LIMIT 1000` | Always. Other roles' query text needs `pg_monitor`. |
| `pg_stat_user_tables` | Table statistics | `SELECT * FROM pg_stat_user_tables LIMIT 1000` | Always |
| `pg_stat_user_indexes` | Index statistics | `SELECT * FROM pg_stat_user_indexes LIMIT 1000` | Always |
| `pg_stat_statements` | Statement statistics | `SELECT * FROM pg_stat_statements LIMIT 1000` | Only when the extension is installed |

## What each view tells you

**`pg_stat_database`** has one row per database on the server: connections, commits and rollbacks, blocks read from disk compared with blocks found in the buffer cache, rows returned and changed, temporary files, deadlocks and conflicts. The cache hit ratio and the commit to rollback ratio are the usual starting points.

**`pg_stat_activity`** has one row per server process: who is connected, from where, what each session is doing, its current query and what it is waiting on. QueryLens leaves out its own collection session.

**`pg_stat_user_tables`** has one row per user table in the connected database: sequential and index scans, rows inserted, updated and deleted, live and dead row estimates, and when the table was last vacuumed and analysed.

**`pg_stat_user_indexes`** has one row per user index: how often it was scanned and how many rows it returned. Indexes that are never scanned are candidates for removal.

**`pg_stat_statements`** has one row per normalised statement: how often it ran, total and mean execution time, rows, and block usage. It is the best place to find the queries that cost the most.

The table and index views cover only the database named in the registration. To watch tables in several databases on one server, register each database separately.

The columns of each view depend on the PostgreSQL version. QueryLens stores and shows whatever the server returns. For the meaning of each column, see the [PostgreSQL documentation on the cumulative statistics system](https://www.postgresql.org/docs/current/monitoring-stats.html) and [pg_stat_statements](https://www.postgresql.org/docs/current/pgstatstatements.html).

## Availability checks

`pg_stat_statements` declares an availability check that runs before its query:

```sql
SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_stat_statements') AS available
```

If it returns false, the view is skipped for that database without an error. Any view is also skipped for the cycle when its query fails with `42P01`, `42501`, `55000`, `0A000` or `42883`. The [collection cycle](/concepts/collection-cycle/#when-a-view-is-skipped) page explains each code.

## Limits

Each query returns at most 1,000 rows (`MAX_ROWS_PER_VIEW`) and has 10 seconds to complete. To collect another view, see [add a collected view](/guides/add-a-collected-view/).
