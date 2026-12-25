---
title: Collected views
description: The PostgreSQL statistics views QueryLens collects, the exact queries and when each is available.
---

The collector reads these views from every registered database on every cycle. They are defined in `COLLECTED_VIEWS` in `src/modules/collector/views.ts`, and each one feeds one section of the [dashboard](/guides/browse-snapshots/).

Every query is limited to the database named in the registration. Three of the views are server-wide in PostgreSQL, so their queries filter on `current_database()`; the table and index views only ever describe the connected database. All five are plain `SELECT`s on a read-only connection.

| View | Dashboard section | Query | Available |
| --- | --- | --- | --- |
| `pg_stat_database` | Overview | `SELECT * FROM pg_stat_database WHERE datname = current_database() LIMIT 1000` | Always |
| `pg_stat_activity` | Connections | `SELECT * FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid() LIMIT 1000` | Always. Other roles' query text needs `pg_monitor`. |
| `pg_stat_user_tables` | Tables | `SELECT * FROM pg_stat_user_tables LIMIT 1000` | Always |
| `pg_stat_user_indexes` | Indexes | `SELECT * FROM pg_stat_user_indexes LIMIT 1000` | Always |
| `pg_stat_statements` | Queries | `SELECT * FROM pg_stat_statements WHERE dbid = (SELECT oid FROM pg_database WHERE datname = current_database()) ORDER BY calls DESC LIMIT 1000` | Only when the extension is installed |

## What each view tells you

**`pg_stat_database`** has one row per database on the server; QueryLens keeps only the registered database's row. It holds connections, commits and rollbacks, blocks read from disk compared with blocks found in the buffer cache, rows returned and changed, temporary files, deadlocks and conflicts. The cache hit ratio and the commit to rollback ratio are the usual starting points.

**`pg_stat_activity`** has one row per server process: who is connected, from where, what each session is doing, its current query and what it is waiting on. QueryLens keeps only sessions connected to the registered database, which also drops server background processes, and leaves out its own collection session.

**`pg_stat_user_tables`** has one row per user table in the connected database: sequential and index scans, rows inserted, updated and deleted, live and dead row estimates, and when the table was last vacuumed and analysed.

**`pg_stat_user_indexes`** has one row per user index: how often it was scanned and how many rows it returned. Indexes that are never scanned are candidates for removal.

**`pg_stat_statements`** has one row per normalised statement for every database on the server; QueryLens keeps only the registered database's statements, matched by its oid. Each row holds how often the statement ran, total and mean execution time, rows, and block usage. It is the best place to find the queries that cost the most. The query orders by `calls`, a column every version has, so the row limit keeps the busiest statements.

The table and index views cover only the database named in the registration. To watch tables in several databases on one server, register each database separately.

The columns of each view depend on the PostgreSQL version. QueryLens stores whatever the server returns, the dashboard uses the columns it understands, and the **All columns** panel shows the rest under readable names. For the meaning of each column, see the [PostgreSQL documentation on the cumulative statistics system](https://www.postgresql.org/docs/current/monitoring-stats.html) and [pg_stat_statements](https://www.postgresql.org/docs/current/pgstatstatements.html).

## Availability checks

`pg_stat_statements` declares an availability check that runs before its query:

```sql
SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_stat_statements') AS available
```

If it returns false, the view is skipped for that database without an error. Any view is also skipped for the cycle when its query fails with `42P01`, `42501`, `55000`, `0A000` or `42883`. The [collection cycle](/concepts/collection-cycle/#when-a-view-is-skipped) page explains each code.

## Snapshots collected before the filters

Snapshots collected by earlier versions of QueryLens hold every database on the server. The snapshot service filters them on read in the same way, by database name for `pg_stat_database` and `pg_stat_activity` and by oid for `pg_stat_statements`, so they never show another database either.

## Limits

Each query returns at most 1,000 rows (`MAX_ROWS_PER_VIEW`) and has 10 seconds to complete. To collect another view, see [add a collected view](/guides/add-a-collected-view/).
