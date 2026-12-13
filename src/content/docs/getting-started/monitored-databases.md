---
title: Monitored database access
description: Create a least privilege PostgreSQL role for QueryLens and enable the optional statistics extension.
---

QueryLens needs a login on each database it monitors. It only ever reads, so give it a dedicated role with read access to the statistics views and nothing else.

## Create a role

Run this on the monitored server as a superuser, replacing the password and database name:

```sql
CREATE ROLE querylens_monitor LOGIN PASSWORD 'choose-a-strong-password';
GRANT pg_monitor TO querylens_monitor;
GRANT CONNECT ON DATABASE app_db TO querylens_monitor;
```

`pg_monitor` is a built-in PostgreSQL role that can read every statistics view, including other users' sessions in `pg_stat_activity`. Without it, PostgreSQL hides the query text and some columns of sessions that belong to other roles. QueryLens still collects the view, but it shows less.

## Enable statement statistics

`pg_stat_statements` is collected only when the extension is installed in the monitored database. It needs to be preloaded by the server and created in the database:

```ini
# postgresql.conf, then restart PostgreSQL
shared_preload_libraries = 'pg_stat_statements'
```

```sql
CREATE EXTENSION pg_stat_statements;
```

Before reading the view, QueryLens checks `pg_extension` for the extension. If it is missing, the view is skipped for that database and the other four views are collected as usual. The snapshot viewer then marks it as not available on that database.

## Network access

The QueryLens host must be able to reach the database host and port. Connections time out after 5 seconds, and each statement after 10 seconds, so a slow or unreachable server never holds up a collection cycle for long.

## What the session looks like on the server

Every collection opens a new connection, runs its queries and closes it again. On the monitored server it appears in `pg_stat_activity` with `application_name = 'querylens'`. QueryLens excludes its own backend from the activity snapshot with `WHERE pid <> pg_backend_pid()`.

The session option `default_transaction_read_only=on` is set at connect time. Any write attempt fails with SQLSTATE `25006`, so even a bug in QueryLens cannot change your data.

## TLS

This version does not support TLS to monitored databases. Servers that insist on encrypted connections report "SSL negotiation failed". Allow plain connections from the QueryLens host (for example with a `host` line in `pg_hba.conf` limited to that address) or run QueryLens on the same private network as the database. See [known limitations](/reference/limitations/).
