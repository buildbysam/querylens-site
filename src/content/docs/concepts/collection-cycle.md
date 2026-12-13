---
title: Collection cycle
description: How the scheduler times collection, what happens to each database on every tick, and how failures are contained.
---

The collector is the part of QueryLens that actually talks to your databases. It runs inside the main process on a fixed schedule and needs no user interaction.

## The scheduler

`createScheduler()` in `src/modules/collector/scheduler.ts` is a small fixed interval scheduler built on `setTimeout`. The process creates one instance with the interval from `COLLECTION_INTERVAL_SECONDS` and `collectAll` as its job.

```mermaid
stateDiagram-v2
    [*] --> Stopped
    Stopped --> Waiting: start() runs a cycle now
    Waiting --> Running: tick
    Running --> Waiting: cycle finished
    Running --> Running: tick while running is skipped
    Waiting --> Stopped: stop()
    Running --> Stopped: stop() waits up to 10 s
    Stopped --> Waiting: resume() waits one interval
```

Three rules shape its behaviour:

**Ticks stay on schedule.** When a tick fires, the next one is scheduled at `scheduledFor + interval`, before the cycle starts. A cycle that takes 20 seconds does not push the schedule back by 20 seconds. The difference between when a tick was due and when it actually ran is recorded as drift, and the health page flags drift above 5 seconds.

**Cycles never overlap.** If a tick arrives while the previous cycle is still running, it is skipped. The skip is counted, logged as a warning and recorded as a "Tick skipped" internal event. A database that is slow every time therefore shows up on the health page instead of piling up connections.

**Stopping is clean.** `stop()` clears the timer and then waits up to 10 seconds for a running cycle to finish, so target connections close properly during shutdown. `resume()` restarts a stopped scheduler with the first cycle one interval later, not immediately.

The scheduler also keeps the numbers the health page shows: the last tick, the last completion, the average duration of the last 20 cycles, and every error from the last hour.

## One cycle

`collectAll()` reads the registered databases from the metadata database and visits them with four workers, so at most four databases are being collected at the same time. Each worker takes the next database from a shared index until none are left.

```mermaid
sequenceDiagram
    participant S as Scheduler
    participant C as Collector
    participant M as Metadata DB
    participant T as Monitored DB
    S->>C: tick
    C->>M: SELECT registered databases
    loop each database, four at a time
        C->>C: decrypt stored password
        C->>T: connect read-only
        C->>T: pg_postmaster_start_time()
        loop each configured view
            C->>T: availability check, if the view has one
            C->>T: SELECT * FROM view LIMIT 1000
            T-->>C: rows
        end
        C->>T: disconnect
        C->>M: INSERT one snapshot per view
        C->>C: record status in memory
    end
    C-->>S: per database results
```

For each database, `collectDatabase()`:

1. Decrypts the stored password. If decryption fails, typically because `ENCRYPTION_KEY` changed, the database is marked unreachable with a reason that says so, and the worker moves on.
2. Opens a session with `default_transaction_read_only=on`, `application_name=querylens`, a 5 second connect timeout and a 10 second statement timeout.
3. Reads `pg_postmaster_start_time()`, which becomes the uptime on the databases page.
4. Reads each view in [the configured list](/reference/collected-views/), in order.
5. Closes the session in a `finally` block, whatever happened.
6. Inserts one snapshot per collected view. Every snapshot from the same visit shares one `captured_at`, taken when the visit started.
7. Records the result in memory: reachable or not, when it was checked, the server start time, how many views were collected, and a short failure reason when it failed.

`collectDatabase()` never throws. Each database succeeds or fails on its own, and one broken database never stops the others.

## When a view is skipped

A view is left out for this cycle, and the rest of the visit carries on, when:

- its availability check returns false (`pg_stat_statements` checks `pg_extension` first), or
- the query fails with one of these SQLSTATE codes:

| Code | Meaning | Typical cause |
| --- | --- | --- |
| `42P01` | undefined table | The view does not exist on this server version. |
| `42501` | insufficient privilege | The role cannot read the view. |
| `55000` | object not in prerequisite state | The extension exists but is not preloaded. |
| `0A000` | feature not supported | The server does not support the view. |
| `42883` | undefined function | A function behind the view is missing. |

Any other query error also skips the view, but is logged as a warning with its code so it can be investigated.

## How values are stored

The collector does not reshape the data. The `pg` client is configured with custom type parsers in `src/shared/lib/pg-client.ts`:

| PostgreSQL type | Stored as |
| --- | --- |
| `bool` | JSON boolean |
| `int2`, `int4`, `int8`, `oid`, `xid`, `float4`, `float8`, `numeric` | JSON number, unless it is an integer beyond 2^53, which stays text to keep its precision |
| everything else (timestamps, intervals, `inet`, arrays, `name`, text) | PostgreSQL's own text representation |

Rows keep the column order of the view. [Snapshot storage](/concepts/snapshot-storage/) explains why that is preserved end to end.

## Failure reasons

Connection errors are reduced to short, fixed messages before they are stored, logged or shown. Credentials, connection strings and raw server messages never leave the collector.

| Reason | Cause |
| --- | --- |
| Connection refused | Nothing is listening on that host and port. |
| Host not found | DNS lookup failed. |
| Host unreachable | The network path failed or the connection was reset. |
| Connection timed out | No answer within 5 seconds. |
| Authentication failed | Wrong password (`28P01`). |
| Access denied for this user | `pg_hba.conf` rejected the login (`28000`). |
| Database does not exist | `3D000`. |
| Too many connections | `53300`. |
| Server is starting up or shutting down | `57P03`. |
| Insufficient privilege | `42501` while connecting. |
| SSL negotiation failed | The server requires TLS. |
| Could not connect | Anything else. |

## Status and events

The in-memory status feeds the databases page and `GET /api/databases`, where each database is `connected`, `unreachable` or `pending` (not visited since the process started).

Internal events are written only when something changes: the scheduler started or resumed, a tick was skipped, a whole cycle failed, a database became unreachable, or a database recovered. An unreachable database therefore produces one event, not one per minute. The events appear under **Recent Internal Events** on the health page.

A cycle as a whole fails only when something outside a single database breaks, usually the metadata database. The collector service on the health page then turns critical.

## Settings

| Setting | Where | Default |
| --- | --- | --- |
| Interval | `COLLECTION_INTERVAL_SECONDS` | 60 seconds, allowed 10 to 3600 |
| Databases collected in parallel | `CONCURRENCY` in `collector/service.ts` | 4 |
| Rows per view | `MAX_ROWS_PER_VIEW` in `collector/views.ts` | 1000 |
| Connect and statement timeouts | `src/shared/lib/pg-client.ts` | 5 s and 10 s |
| Shutdown wait | `stop()` in `collector/scheduler.ts` | 10 s |
