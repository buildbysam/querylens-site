---
title: Browse snapshots
description: Use the snapshot viewer to read the latest statistics of any database and view.
---

The snapshot viewer at `/app/snapshots` shows the most recent snapshot of one view of one database as a table.

## Choosing what to look at

- **Database:** the pill in the top bar opens a dropdown of registered databases with a search box.
- **View:** the segmented control above the table lists the [collected views](/reference/collected-views/). Views that have never been collected for the selected database are marked as unavailable.

The selection is kept in the URL as `?database=<id>&view=<name>`, so you can bookmark or share a particular view. Without parameters the viewer opens the first database and its first available view.

## Reading the table

The columns are exactly the columns of the PostgreSQL view, in the same order, with headers in title case. Numbers are right aligned with tabular figures so that columns of counters line up. `NULL` appears as `-`.

The header shows when the snapshot was captured and how many rows it has. Snapshots hold at most 1,000 rows per view.

## Staying up to date

While the tab is visible, the viewer checks for a newer snapshot every 30 seconds and replaces the rows in place. An "Updated N s ago" label shows how fresh the data is, and **Refresh** checks immediately.

The viewer only reads what the collector has stored. A new snapshot appears once per collection interval (60 seconds by default), so checking more often than that does not produce newer data.

## Empty states

| Message                             | Meaning                                                                                               |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
| This view returned no rows          | The view was collected but was empty, for example `pg_stat_user_tables` in a database without tables. |
| No snapshots collected yet          | The collector has not visited this database successfully yet. Check the databases page.               |
| View not available on this database | Other views were collected but never this one. Usually `pg_stat_statements` without the extension.    |
| Couldn't load snapshots             | The request failed. Whatever was already on screen stays there; use **Retry**.                        |

## Getting the data as JSON

Everything the viewer shows comes from the snapshot API, which you can call yourself with a signed-in session. `GET /api/snapshots/latest?database=<id>` returns the latest snapshot of every view; `GET /api/snapshots?database=<id>&view=<name>&limit=20` returns up to 20 recent snapshots of one view. See the [HTTP API reference](/reference/http-api/#snapshots).
