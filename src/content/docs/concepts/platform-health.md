---
title: Platform health
description: How QueryLens checks its own services, the thresholds it uses, and how the probes differ from the health page.
---

QueryLens reports on itself in two ways. The `/health` page is for people: it shows each internal service, its recent history and an event log. The `/healthz` and `/readyz` probes are for machines: a container runtime or load balancer can call them without signing in.

The health page never shows statistics from monitored databases. Those belong to the snapshot viewer.

## The sampler

`startHealthSampler()` runs the checks once at start up and then every 30 seconds. Each run produces a report with the status of three services and the process details.

```mermaid
flowchart TD
    timer["Every 30 s"] --> run["runHealthChecks()"]
    refresh["Refresh button<br/>?check=1"] --> run
    run --> meta["Metadata database<br/>SELECT 1"]
    run --> coll["Collector<br/>from scheduler state"]
    run --> sched["Scheduler<br/>from scheduler state"]
    meta --> overall["Overall status<br/>worst of the three"]
    coll --> overall
    sched --> overall
    overall --> latest["Latest report"]
    overall --> history["History<br/>last 40 samples per service"]
    overall --> events["Internal event<br/>when a status changes"]
```

Pages read the latest report instead of running the checks on every request. If a manual refresh and a timed sample overlap, they share one run.

## Services and thresholds

| Service | Healthy | Degraded | Critical |
| --- | --- | --- | --- |
| Metadata database | `SELECT 1` answers in under 250 ms and no client is waiting for a pool connection | 250 ms or slower, or clients are waiting | The query fails or takes longer than 3 seconds |
| Collector | The last cycle succeeded and one completed within twice the interval | No cycle has completed within twice the interval (**Stale**), or the scheduler is stopped | The last cycle failed as a whole (**Failed**) |
| Scheduler | Active and drift within 5 seconds | Stopped (**Paused**) or drift above 5 seconds | Never |

The overall status is the worst of the three.

"Errors in the last hour" on the collector card counts every failed database collection. An unreachable monitored database raises that count, but it does not make the collector unhealthy, because the collector itself is doing its job.

## History and events

The sampler keeps the last 40 samples per service, about 20 minutes at the default rate, and the health page draws them as a timeline strip on each card.

When a service changes status, the sampler writes an internal event such as "Collector degraded" or "Metadata database recovered". The collector and scheduler write their own events (scheduler started or resumed, tick skipped, cycle failed, database unreachable or recovered). The event log keeps the latest 200 in memory; the page shows those from the last hour, newest first, up to 50.

## The JSON payload

`GET /health` with `Accept: application/json` returns the report as JSON: `200` when healthy or degraded, `503` when critical. Add `?check=1` to run the checks now instead of returning the latest sample. The same payload is shown in the page's diagnostic modal.

Before it is returned, any key that looks like it might hold a secret (anything matching `pass`, `secret`, `token`, `key`, `dsn`, `url`, `connection` or `credential`) has its value replaced with `••••`. The full shape is in the [HTTP API reference](/reference/http-api/#get-health).

## Probes

| Probe | Checks | Answer |
| --- | --- | --- |
| `GET /healthz` | Nothing beyond the process answering HTTP | `200 {"status":"ok"}` |
| `GET /readyz` | `SELECT 1` on the metadata database with a 2 second timeout | `200 {"status":"ready"}` or `503 {"status":"unavailable"}` |

Both are registered right after the request ID middleware, before CSRF, rate limiting, access logging and sign in. They never appear in the access log, are never rate limited and reveal nothing except a status word.

The Docker image's `HEALTHCHECK` calls `/healthz`. Use `/readyz` for a load balancer or an orchestrator's readiness check, so traffic stops while the metadata database is away.

## When the metadata database is down

Signing in needs the metadata database, so in that state `/health` itself cannot load and the 503 page appears instead, retrying automatically after 3 seconds. `/readyz` reports `unavailable`. `/healthz` keeps answering, because the process is alive and restarting it would not help.
