---
title: Monitor platform health
description: Read the health page, act on degraded services and use the probes from your infrastructure.
---

The health page at `/health` tells you whether QueryLens itself is working. If snapshots stop appearing, start here.

## The banner

The banner at the top summarises the latest sample:

| Banner | Meaning |
| --- | --- |
| All systems operational | All three services are healthy. |
| Partial degradation detected | At least one service is degraded and none is critical. |
| Platform is down | At least one service is critical. |

It also shows how many of the three services are healthy and when they were last checked. The sidebar shows the same overall status on every page.

## Service cards

Each card shows a status badge, the service's metrics and a timeline of its last 40 samples.

| Card | Metrics |
| --- | --- |
| Metadata database | Connection state, query latency, pool connections in use and the pool maximum |
| Collector | Databases collected and failing in the last cycle, last tick, errors in the last hour, average cycle time, next tick |
| Scheduler | State, interval, drift, next run and process uptime |

The thresholds behind each status are on the [platform health](/concepts/platform-health/#services-and-thresholds) page.

## Acting on a problem

| You see | What to do |
| --- | --- |
| Metadata database degraded | Latency is 250 ms or more, or requests are queuing for pool connections. Check the database server's load. **Retry now** runs the checks again. |
| Collector stale | No cycle has finished within twice the interval. A monitored database may be hanging until its statement timeout on every visit. **View last error** shows the most recent failure. |
| Collector failed | The last cycle failed as a whole, usually because the metadata database was unavailable. |
| Errors in the last hour above zero | At least one monitored database could not be collected. The databases page shows which one and why. |
| Scheduler paused | The scheduler was stopped. **Resume** restarts it after a confirmation; the next cycle runs one interval later. |
| Scheduler degraded | Ticks are running more than 5 seconds late, usually because the process is starved of CPU. |

**Recent Internal Events** lists what changed in the last hour, newest first: services changing status, the scheduler starting or resuming, skipped ticks, failed cycles, and databases becoming unreachable or recovering.

## Refreshing and diagnostics

The page refreshes itself every 30 seconds; a draining bar shows when. **Refresh** runs every check immediately instead of showing the latest sample. **Run full diagnostic** opens the full health payload as JSON, with anything secret-looking redacted, and **Copy status JSON** puts it on the clipboard for a bug report.

## Using the probes

For infrastructure, use the unauthenticated probes rather than the page:

```bash
curl -fsS http://localhost:8000/healthz   # {"status":"ok"}: the process answers
curl -fsS http://localhost:8000/readyz    # {"status":"ready"}, or 503 when the metadata database is away
```

Point liveness checks at `/healthz` and readiness checks or load balancer health checks at `/readyz`. The Docker image already uses `/healthz` for its `HEALTHCHECK`.

You can also poll the full report as JSON with a signed-in session: `GET /health` with `Accept: application/json` answers `503` when the platform is critical.
