---
title: First run
description: Sign in, register your first database and check that collection is working.
---

With QueryLens running and an account created, these steps take you to your first collected snapshot.

## 1. Sign in

Open `/login` and sign in. After signing in you land on the database list at `/app/databases`.

## 2. Register a database

Choose **Register Database**, fill in the connection details and select **Test Connection**. QueryLens opens a read-only session, runs `SHOW server_version` and tells you whether it worked. When it does, select **Register**.

QueryLens tests the connection again on the server before saving, so a database that cannot be reached is never stored. The password is encrypted before it reaches the database. [Register a database](/guides/register-a-database/) covers the form and the possible error messages in detail.

## 3. Wait for the first collection

The collector runs once when the process starts and then once every `COLLECTION_INTERVAL_SECONDS` (60 by default). A newly registered database shows as **Pending** until the next cycle has visited it. After that its card shows whether it is reachable, when it was last checked, the server's uptime and how many views were collected.

## 4. Open the dashboard

Open **Dashboard**. Pick the database in the top bar and a section from the tabs: Overview, Connections, Tables, Indexes or Queries. The figures and tables appear after the first collection, the charts after a few more, and the page checks for new data every 30 seconds while the tab is visible. See [use the dashboard](/guides/browse-snapshots/).

## 5. Check platform health

Open **Health**. All three services (metadata database, collector and scheduler) should report healthy. If the collector shows errors in the last hour, a registered database is probably unreachable; the databases page shows the reason. See [monitor platform health](/guides/monitor-platform-health/).

## If something is missing

| Symptom | Likely cause |
| --- | --- |
| `pg_stat_statements` is not offered | The extension is not installed in that database. See [monitored database access](/getting-started/monitored-databases/). |
| Session activity shows only your own sessions | The QueryLens role lacks `pg_monitor`. |
| The database stays unreachable with "SSL negotiation failed" | The server requires TLS, which this version does not support. |
| Every database fails with a decryption message | `ENCRYPTION_KEY` changed after the databases were registered. |
