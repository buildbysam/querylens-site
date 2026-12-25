---
title: HTTP API
description: Every endpoint QueryLens serves, with parameters, response shapes and error codes.
---

The JSON API is what the interface itself uses. It is available to any client with a valid session cookie.

## Conventions

| Topic | Rule |
| --- | --- |
| Authentication | Everything requires a session cookie except `GET /`, `GET /login`, `POST /auth/login`, `POST /auth/logout`, the probes, `/favicon.ico` and static files. |
| JSON or HTML | Paths under `/api`, and requests whose `Accept` includes `application/json` but not `text/html`, receive JSON. Everything else receives HTML. |
| CSRF | Requests other than `GET`, `HEAD` and `OPTIONS` must send an `Origin` header equal to `APP_ORIGIN`, or they get `403`. |
| Request ID | Every response has an `X-Request-Id: req_<12 hex>` header. Error bodies repeat it. |
| Rate limits | Per client address per 15 minutes: 100 requests without a session cookie, 600 with one. `POST /auth/login` is also limited to 15 per 30 minutes. Over the limit: `429` with `Retry-After`. |
| Credentials | No endpoint ever returns a registered database password. |

### Response envelope

```ts
interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
}
```

### Errors

```json
{
  "success": false,
  "statusCode": 404,
  "message": "Not found.",
  "requestId": "req_8b111cf8890b"
}
```

| Status | When | Extra fields |
| --- | --- | --- |
| `400` | Invalid parameters or a malformed body | |
| `401` | No valid session | The session check answers `{ "error": "Unauthorized" }` |
| `403` | Missing or foreign `Origin` header | `message` names the reason |
| `404` | Unknown path or database | |
| `422` | Validation failed, or the connection test failed on register | `fieldErrors` or `data` |
| `429` | Rate limit exceeded | `retryAfter` in seconds and a `Retry-After` header |
| `500` | Unexpected error | |
| `503` | Metadata database unavailable | `retryAfter: 3` and a `Retry-After` header |

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/auth/login` | Sign in and start a session |
| `POST` | `/auth/logout` | End the current session |
| `GET` | `/api/databases` | List registered databases with collection status |
| `POST` | `/api/databases/test` | Test a connection without saving |
| `POST` | `/api/databases` | Register a database |
| `GET` | `/api/views` | List the collected views |
| `GET` | `/api/snapshots` | Recent snapshots of one view |
| `GET` | `/api/snapshots/latest` | Latest snapshot of each view |
| `GET` | `/api/dashboard` | Figures, charts and table for one dashboard section |
| `GET` | `/health` | Platform health page or JSON |
| `POST` | `/health/scheduler/resume` | Resume a stopped scheduler |
| `GET` | `/healthz` | Liveness probe, no session needed |
| `GET` | `/readyz` | Readiness probe, no session needed |

## Authentication

### `POST /auth/login`

Takes a form body (`application/x-www-form-urlencoded` or `multipart/form-data`).

| Field | Rules |
| --- | --- |
| `email` | A valid email address. |
| `password` | 1 to 256 characters. |
| `next` | Optional. A same-origin path to return to; anything else falls back to `/app/databases`. |

| Outcome | Response |
| --- | --- |
| Success | `302` to `next`, with `access_token` and `refresh_token` cookies set |
| Invalid email format | `400`, the sign in page with a message |
| Wrong email or password | `401`, the sign in page with "Invalid email or password." and the email kept |
| Malformed body | `400` error page |
| Too many attempts | `429` error page with a countdown |

### `POST /auth/logout`

No body. Deletes the session behind the refresh cookie, clears both cookies and redirects to `/login`.

## Databases

### Database input

`POST /api/databases/test` and `POST /api/databases` take this JSON body:

| Field | Type | Rules |
| --- | --- | --- |
| `name` | string | 1 to 100 characters, trimmed |
| `host` | string | 1 to 255 characters: letters, digits, `.`, `-`, `_`, `:`, `[`, `]` |
| `port` | integer | 1 to 65535; numeric strings are accepted |
| `databaseName` | string | 1 to 63 characters |
| `username` | string | 1 to 63 characters |
| `password` | string | 0 to 1024 characters |

Invalid input returns `422`:

```json
{
  "success": false,
  "statusCode": 422,
  "message": "Check the highlighted fields.",
  "fieldErrors": {
    "host": "Enter a hostname or IP address."
  }
}
```

### `GET /api/databases`

Returns all registered databases, ordered by name.

```ts
type Response = ApiResponse<DatabaseSummary[]>;

interface DatabaseSummary {
  id: string;
  name: string;
  host: string;
  port: number;
  databaseName: string;
  username: string;
  createdAt: string;               // ISO 8601
  state: "connected" | "unreachable" | "pending";
  checkedAt: string | null;        // last collection attempt
  uptimeSeconds: number | null;    // monitored server uptime
  viewsAvailable: number | null;   // views collected in the last cycle
  lastCollectedAt: string | null;  // newest snapshot
}
```

`state` is `pending` until the collector has visited the database since the process started.

### `POST /api/databases/test`

Opens a read-only session and runs `SHOW server_version`. Answers `200` whether or not the connection worked; only invalid input gives `422`.

```json
{ "success": true, "statusCode": 200, "message": "Connected", "data": { "ok": true, "serverVersion": "17.2" } }
```

```json
{ "success": false, "statusCode": 200, "message": "Connection refused", "data": { "ok": false, "reason": "Connection refused" } }
```

`reason` is one of: `Connection refused`, `Host not found`, `Host unreachable`, `Connection timed out`, `Authentication failed`, `Access denied for this user`, `Database does not exist`, `Too many connections`, `Server is starting up or shutting down`, `Insufficient privilege`, `SSL negotiation failed`, `Could not connect`.

### `POST /api/databases`

Tests the connection again, then stores the database with its password encrypted.

| Outcome | Status | Body |
| --- | --- | --- |
| Registered | `201` | `data` holds `id`, `name`, `host`, `port`, `databaseName`, `username` and `createdAt` |
| Connection failed | `422` | `data` is `{ ok: false, reason }` |
| Invalid input | `422` | `fieldErrors` |
| Body is not JSON | `400` | |

## Snapshots

### `GET /api/views`

| Query | Required | Description |
| --- | --- | --- |
| `database` | No | A database ID. When given, `available` is true only for views with at least one snapshot for that database. |

```ts
type Response = ApiResponse<{ name: string; label: string; description: string; available: boolean }[]>;
```

### `GET /api/snapshots`

| Query | Required | Description |
| --- | --- | --- |
| `database` | Yes | Database ID |
| `view` | Yes | One of the configured view names |
| `limit` | No | 1 to 20, default 5 |

Returns snapshots of one view, newest first.

### `GET /api/snapshots/latest`

| Query | Required | Description |
| --- | --- | --- |
| `database` | Yes | Database ID |
| `view` | No | Limit the result to one view. The dashboard's **All columns** panel uses this. |

Returns the latest snapshot of each view, in configured view order. Reading never triggers a collection.

```ts
interface SnapshotRecord {
  id: string;
  viewName: string;
  capturedAt: string;                    // ISO 8601
  rowCount: number;
  payload: Record<string, unknown>[];    // rows as collected, in the view's column order
}
```

Rows always belong to the requested database only. Snapshots collected before QueryLens filtered by database are filtered when they are read, and `rowCount` counts the rows that remain.

Both snapshot endpoints return `400` for an invalid ID or unknown view name and `404` for an unknown database.

## Dashboard

### `GET /api/dashboard`

| Query | Required | Description |
| --- | --- | --- |
| `database` | Yes | Database ID |
| `section` | Yes | `overview`, `connections`, `tables`, `indexes` or `queries` |
| `range` | No | `1h`, `6h` or `24h`, default `1h`. Used by the charts in `overview` and `connections`. |

Returns what one section of the dashboard shows, worked out from the stored snapshots. Values are raw numbers with a unit; the page formats them.

```ts
type Unit = "count" | "percent" | "ms" | "seconds" | "bytes" | "perMinute" | "timestamp" | "text";

interface DashboardData {
  section: string;
  range: "1h" | "6h" | "24h";
  state: "ok" | "empty" | "unavailable";   // empty: nothing collected yet; unavailable: view not on this database
  capturedAt: string | null;                // ISO 8601, the latest snapshot used
  stats: { label: string; hint: string; value: number | null; unit: Unit; tone?: "warning" | "danger" }[];
  charts: {
    title: string; hint: string; unit: Unit;
    times: number[];                        // seconds since the epoch
    series: { label: string; values: (number | null)[]; color?: string }[];
  }[];
  bars: {
    title: string; hint: string; unit: Unit;
    parts?: [string, string];               // names of the two parts of a split bar
    items: { label: string; title?: string; values: number[] }[];
    emptyText: string;
  }[];
  table: {
    title: string; hint: string;
    columns: { key: string; label: string; hint?: string; unit: Unit; badgeKey?: string; wide?: boolean }[];
    rows: Record<string, string | number | null>[];
    total: number;                          // rows before the table was limited
    emptyText: string;
  } | null;
  countersSince?: string | null;            // overview: last statistics reset
}
```

Rates such as transactions per minute are differences between consecutive snapshots. A `null` in a chart series marks an interval where the counters were reset, for example by a server restart. Long ranges are thinned to at most 120 evenly spaced snapshots.

Returns `400` for an invalid ID, section or range and `404` for an unknown database.

## Health

### `GET /healthz` and `GET /readyz`

| Path | Checks | Response |
| --- | --- | --- |
| `/healthz` | Nothing beyond the process answering | `200 {"status":"ok"}` |
| `/readyz` | `SELECT 1` on the metadata database, 2 second timeout | `200 {"status":"ready"}` or `503 {"status":"unavailable"}` |

They run before CSRF, rate limiting, access logging and sign in.

### `GET /health`

| Query | Description |
| --- | --- |
| `check=1` | Run every check now instead of returning the latest 30 second sample. |

Returns the page by default. With `Accept: application/json` it returns the health report: `200` when healthy or degraded, `503` when critical.

```json
{
  "status": "healthy",
  "checkedAt": "2026-11-17T09:51:58.083Z",
  "services": {
    "metadata": {
      "status": "healthy",
      "label": "Connected",
      "connected": true,
      "latencyMs": 11,
      "pool": { "used": 1, "total": 2, "waiting": 0, "max": 10 },
      "checkedAt": "2026-11-17T09:51:58.083Z"
    },
    "collector": {
      "status": "healthy",
      "label": "Running",
      "running": 1,
      "failing": 0,
      "lastTickAt": "2026-11-17T09:51:30.002Z",
      "lastCompletedAt": "2026-11-17T09:51:30.016Z",
      "errorsLastHour": 0,
      "averageTickMs": 14,
      "intervalSeconds": 60,
      "nextRunAt": "2026-11-17T09:52:30.002Z",
      "stale": false,
      "lastError": null,
      "lastCycleFailed": false,
      "checkedAt": "2026-11-17T09:51:58.083Z"
    },
    "scheduler": {
      "status": "healthy",
      "label": "Active",
      "active": true,
      "intervalSeconds": 60,
      "driftMs": 1,
      "nextRunAt": "2026-11-17T09:52:30.002Z",
      "startedAt": "2026-11-17T08:49:53.120Z",
      "checkedAt": "2026-11-17T09:51:58.083Z"
    }
  },
  "app": {
    "version": "0.1.0",
    "node": "v22.12.0",
    "uptimeSeconds": 3725,
    "environment": "production"
  }
}
```

`status` is `healthy`, `degraded` or `critical`. In the collector, `running` and `failing` are the numbers of databases collected and failed in the last cycle. Keys that look secret (matching `pass`, `secret`, `token`, `key`, `dsn`, `url`, `connection` or `credential`) have their values replaced with `••••`.

### `POST /health/scheduler/resume`

Resumes a stopped scheduler. The next cycle runs one interval later.

```json
{ "success": true, "statusCode": 200, "message": "Scheduler resumed", "data": { "resumed": true } }
```

When the scheduler was already running, `resumed` is `false` and the message is "Scheduler is already active".

## Page routes

| Route | Session | Description |
| --- | --- | --- |
| `GET /` | No | Redirects to `/app/databases`. |
| `GET /favicon.ico` | No | `301` to `/favicon/favicon.png`. |
| `GET /login` | No | Sign in page. Signed-in users are sent on to `next`. |
| `GET /app` | Yes | Redirects to `/app/databases`. |
| `GET /app/databases` | Yes | Registered databases. `?register=1` opens the register form. |
| `GET /app/snapshots` | Yes | Dashboard. `?database=<id>&section=<name>&range=<1h\|6h\|24h>`; defaults to the first database, Overview and the last hour. An older `?view=<pg view>` opens the matching section. |
| `GET /health` | Yes | Platform health. |
