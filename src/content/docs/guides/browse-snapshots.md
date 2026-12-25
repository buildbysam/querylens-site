---
title: Use the dashboard
description: Read a database's health and performance on the dashboard, section by section.
---

The dashboard at `/app/snapshots` turns the statistics QueryLens collects into headline figures, charts and short tables for one database at a time. Everything on it belongs to the selected database only: other databases on the same PostgreSQL server never appear.

## Choosing what to look at

- **Database:** the pill in the top bar opens a dropdown of registered databases with a search box.
- **Section:** the tabs below the page title switch between Overview, Connections, Tables, Indexes and Queries.
- **Time range:** Overview and Connections draw charts over the last 1 hour, 6 hours or 24 hours.

The selection is kept in the URL as `?database=<id>&section=<name>&range=<1h|6h|24h>`, so you can bookmark or share it. Links from before the dashboard, with `?view=<pg view>`, still open the matching section. Without parameters the dashboard opens the first database on Overview with the last hour.

## The sections

Each section starts with headline figures. Hover the small info icon next to a label for a one-line explanation. A figure turns amber when it deserves a look, and red for deadlocks.

### Overview

Built from `pg_stat_database`.

| Figure | What it means |
| --- | --- |
| Connections | Sessions connected right now, not counting QueryLens itself |
| Transactions / min | Committed and rolled back transactions per minute, from the last two collections |
| Cache hit rate | Share of reads served from memory instead of disk. Healthy databases usually stay above 99% |
| Rollback rate | Share of transactions that were rolled back |
| Deadlocks | Transactions that blocked each other and had to be cancelled |
| Temporary files | Data written to disk because a query ran out of working memory |

Charts show transactions per minute, the cache hit rate and rows read and written per minute across the selected range. The percentages and totals cover the selected range when there is enough history, and otherwise count from the last statistics reset; the page says when that was.

### Connections

Built from `pg_stat_activity`. The figures count client sessions: running a query, idle, idle in transaction, waiting on a lock, and how long the oldest running query has been going. A chart shows sessions over time, two ranked lists break them down by state and by application, and a table lists every session that is not idle, longest running first.

"Idle in transaction" deserves attention: those sessions hold locks and block cleanup until they finish.

### Tables

Built from `pg_stat_user_tables`. Figures for the number of tables, total rows, the share of dead rows and tables that were never vacuumed; ranked lists of the largest tables, the most dead rows and how each table is read (index lookups against full scans); and one table of every table with its rows, dead row share, index use and when it was last cleaned.

### Indexes

Built from `pg_stat_user_indexes`. Figures for the number of indexes, unused indexes and total lookups, a ranked list of the most used indexes, and one table of every index. Indexes that were never used are marked **Unused**: they slow down writes and take space, so they may be worth removing.

### Queries

Built from `pg_stat_statements`, so it needs that extension (see [monitored database access](/getting-started/monitored-databases/)). Figures for distinct queries, total runs, total time and average time; a ranked list of the queries that took the most time; and a table of the top 50 with their runs, average and total time and share of all query time.

## All columns

Every section ends with a collapsed **All columns** panel. It shows every column PostgreSQL reported in the latest collection, under readable names: hover a header for its meaning and the original column name. Identifiers are shown as they are, other numbers are grouped, timestamps use your local time, and `NULL` appears as `-`.

## Charts

Charts need at least two collections, so a newly registered database shows "This chart fills in after a few more collections" for the first minutes. Hovering a chart shows the values at that moment in the legend above it; otherwise the legend shows the latest values.

Counters in PostgreSQL grow from the last statistics reset. When a server restarts or its statistics are reset, the chart leaves a gap for that interval instead of drawing a false spike.

## Staying up to date

While the tab is visible, the dashboard reloads the current section every 30 seconds. An "Updated N s ago" label shows how fresh the data is, and **Refresh** reloads immediately.

The dashboard only reads what the collector has stored. New data appears once per collection interval (60 seconds by default), so checking more often than that does not produce newer data.

## Empty states

| Message | Meaning |
| --- | --- |
| No statistics collected yet | The collector has not visited this database successfully yet. Check the databases page. |
| Query statistics are turned off | `pg_stat_statements` is not installed on this database. |
| Not available on this database | Other statistics were collected but never these. Usually a permissions problem for the monitoring user. |
| Couldn't load the dashboard | The request failed. Whatever was already on screen stays there; use **Retry**. |

## Getting the data as JSON

Everything the dashboard shows comes from the HTTP API, which you can call yourself with a signed-in session. `GET /api/dashboard?database=<id>&section=<name>` returns the figures, chart series and table of one section, and the snapshot endpoints return the stored rows. See the [HTTP API reference](/reference/http-api/#dashboard).
