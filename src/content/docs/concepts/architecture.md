---
title: Architecture
description: The parts of QueryLens, how they talk to each other, and where state lives.
---

QueryLens is one Node.js process. Inside it, four parts cooperate: the HTTP application that serves pages and JSON, the collector scheduler, the health sampler, and the views that render the interface. The process talks to two kinds of database: its own **metadata database**, where everything it stores lives, and the **monitored databases**, which it only reads.

```mermaid
flowchart LR
    browser["Browser"] -->|HTTP| app
    subgraph process["QueryLens process"]
        app["HTTP application<br/>Hono"]
        scheduler["Collector scheduler"]
        sampler["Health sampler"]
    end
    app -->|"reads and writes"| meta[("Metadata database")]
    scheduler -->|"read-only sessions"| targets[("Monitored databases")]
    scheduler -->|"inserts snapshots"| meta
    sampler -->|"SELECT 1"| meta
    sampler -->|"reads state"| scheduler
```

## Components

| Component | Location | Responsibility |
| --- | --- | --- |
| Process entry | `src/index.ts` | Starts the HTTP server, then the scheduler and the health sampler. Handles graceful shutdown. |
| HTTP application | `src/app.ts` | `createApp()` builds the Hono app: middleware, routes and error handlers. It has no side effects, so it can be imported without starting anything. |
| Configuration | `src/config.ts` | Loads the `.env` files and validates every variable with Zod. |
| Collector | `src/modules/collector` | The list of collected views, the per database collection, the scheduler and in-memory status. |
| Health | `src/modules/health` | Checks of QueryLens's own services, the 30 second sampler, the `/health` page and the `/healthz` and `/readyz` probes. |
| Web interface | `src/modules/pages`, `src/shared/views` | Server-rendered pages, layouts and shared components. |
| Client modules | `public/js` | Plain ES modules that register Alpine.js components for the interactive parts. |
| Metadata access | `src/shared/db` | The Drizzle schema and the single connection pool. |

## Modules

The code is organised by feature. Each module owns its routes, its logic and its types, and modules use each other only through exported functions.

| Module | Path | Responsibility |
| --- | --- | --- |
| Authentication | `src/modules/auth` | Sign in, sign out and login validation. |
| Databases | `src/modules/databases` | Registration, connection testing and the list with collection status. |
| Collector | `src/modules/collector` | Scheduled collection, snapshot storage and the optional retention cleanup. |
| Snapshots | `src/modules/snapshots` | Read access to stored snapshots, limited to the registered database (`/api/views`, `/api/snapshots`, `/api/dashboard`). |
| Dashboard | `src/modules/dashboard` | Figures, chart series and short tables worked out from snapshots. Read-only. |
| Health | `src/modules/health` | Platform checks, the sampler, health routes and probes. |
| Pages | `src/modules/pages` | Thin page compositions: login, databases, dashboard, health and the error template. |
| Shared | `src/shared` | Metadata access, utilities, middleware, layouts and components. |

```mermaid
flowchart TD
    pages["Pages"] --> databases["Databases"]
    pages --> dashboard["Dashboard"]
    dashboard --> snapshots["Snapshots"]
    pages --> health["Health"]
    health --> collector["Collector"]
    databases --> collector
    auth["Auth"] --> shared["Shared services"]
    collector --> shared
    databases --> shared
    snapshots --> shared
    health --> shared
```

The databases module reads the collector's in-memory status to show whether each database is reachable. The health module reads the scheduler's state. Nothing reaches into another module's internals.

## Process lifecycle

`src/index.ts` creates the app and starts listening. Only once the server is listening does it start the scheduler (which runs the first collection straight away) and the health sampler (which takes its first sample straight away).

On `SIGTERM` or `SIGINT` the process shuts down in a fixed order so that no connection is left open:

```mermaid
sequenceDiagram
    participant OS as Supervisor
    participant P as Process
    participant H as HTTP server
    participant S as Scheduler
    participant DB as Metadata pool
    OS->>P: SIGTERM
    P->>H: close, stop accepting connections
    H-->>P: closed
    P->>P: stop health sampler
    P->>S: stop, wait up to 10 s for a running cycle
    S-->>P: stopped
    P->>DB: close pool
    P->>OS: exit 0
```

An uncaught exception or unhandled promise rejection is logged and triggers the same shutdown. A container runtime or supervisor is expected to restart the process.

## Where state lives

| State | Where | Survives a restart |
| --- | --- | --- |
| Users, sessions, registered databases, snapshots | Metadata database | Yes |
| Last collection result per database | Collector memory (`collector/state.ts`) | No. Databases show **Pending** until the next cycle. |
| Scheduler timings and errors in the last hour | Scheduler memory | No |
| Health samples (40 per service) and internal events (up to 200) | Sampler and event log memory | No |
| Rate limit counters | Limiter memory | No |

Because some state is in memory, QueryLens is designed to run as a single instance. Two instances would collect every database twice and keep separate rate limit counters. See [known limitations](/reference/limitations/).

## Boundaries

| Boundary | Rule |
| --- | --- |
| Metadata access | Only through `src/shared/db/client.ts`, which owns the one connection pool. |
| Monitored databases | Read-only sessions with a 5 second connect timeout and a 10 second statement timeout, always closed after use. |
| Responses | Credentials never appear in responses, pages or logs. |
| Health reporting | The health page reports on QueryLens itself and never shows monitored database statistics. |

## Read next

- [Request pipeline](/concepts/request-pipeline/) follows a request through the middleware.
- [Collection cycle](/concepts/collection-cycle/) follows the collector through one tick.
