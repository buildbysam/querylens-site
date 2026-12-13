---
title: Known limitations
description: What the current version of QueryLens does not do, and how to work around it.
---

These are deliberate simplifications or gaps in the current version. Each entry says what to do about it today.

| Limitation | Details | Workaround |
| --- | --- | --- |
| Single instance | Collection status, health history, internal events and rate limit counters live in memory. A second instance would collect every database twice. | Run one instance and let your supervisor restart it. |
| No snapshot retention | Snapshots accumulate until you delete them. | Delete old rows on a schedule, for example `DELETE FROM snapshots WHERE captured_at < now() - interval '30 days'`. |
| No TLS to monitored databases | Servers that require encrypted connections fail with "SSL negotiation failed". | Allow plain connections from the QueryLens host only, or keep QueryLens on the same private network. |
| `LOG_LEVEL` not applied | The variable is validated but the logger always uses `info` in production and `debug` in development. | None needed for normal use. |
| Logs only in files in production | Nothing but the start up and shutdown lines reaches standard output. | Read the files in `LOG_FILE_PATH`, or the `logs` volume in Docker. |
| Rate limits by connection address | The limiter uses the TCP peer address. Behind a reverse proxy, every user shares the proxy's address and counter. | Keep this in mind when sizing limits for many users behind one proxy. |
| No user or database management screens | Accounts are created with a script; databases cannot be edited or deleted from the interface. | Use `create-admin.js`, and SQL for removal. See [manage users](/guides/manage-users/) and [register a database](/guides/register-a-database/#changing-or-removing-a-database). |
| No roles | Every account can see and do everything. | Only create accounts for people who need full access. |
| Status resets on restart | Until the first cycle after a restart, every database shows **Pending**. | Wait one interval. |
| No automated tests | The repository currently has no test suite. | Run `pnpm typecheck` and check changes by hand. |

## Out of scope by design

Some things are not missing but deliberately left out to keep QueryLens small: dashboards and charts, alerting and notifications, a SQL console, a schema explorer, query plan visualisation, replication monitoring, CSV export, an audit log, live push over WebSockets or Server-Sent Events, external queues, and self-service sign up.
