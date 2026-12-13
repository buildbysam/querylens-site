---
title: Error handling
description: How every failure becomes one of seven designed error pages or a JSON error, and how to trace it in the logs.
---

Users never see a raw framework error, a stack trace or a blank page. Every failure, whether it is an unknown path, a rejected form or an exception deep in a query, goes through one place: `src/shared/middleware/errors.tsx`.

## The flow

```mermaid
flowchart TD
    throw["Error thrown anywhere"] --> kind{"What was thrown?"}
    kind -->|HTTPException| status["Use its status"]
    kind -->|"metadata DB connection error"| s503["503, Retry-After: 3"]
    kind -->|"anything else"| s500["500"]
    nf["No route matched"] --> s404["404"]
    status --> map["Map to a designed code"]
    s503 --> map
    s500 --> map
    s404 --> map
    map --> want{"wantsJson?"}
    want -->|yes| json["JSON error with requestId"]
    want -->|no| page["Error page with request ID,<br/>time and path"]
```

## Designed codes

There are seven designed pages: 400, 401, 403, 404, 429, 500 and 503. Any other status is mapped to the nearest one: other 4xx statuses become 400 and other 5xx statuses become 500. What each page says and offers is listed in the [error pages reference](/reference/error-pages/).

## Telling an outage from a bug

Before falling back to 500, the handler checks whether the error, or any error in its `cause` chain up to five levels deep, is a connection failure of the metadata database. Network errors such as `ECONNREFUSED` and `ETIMEDOUT`, PostgreSQL's admin shutdown and connection exception codes (`57P01`, `57P02`, `57P03`, `08000`, `08001`, `08003`, `08006`), `53300` (too many connections), and the pool's "Connection terminated" and connect timeout messages all count.

Those become a 503 with `Retry-After: 3` instead of a 500. The 503 page retries on its own after three seconds, so a database restart looks like a short pause rather than a crash.

## JSON or HTML

The handler uses `wantsJson()`, the same rule as the session check. Paths under `/api` and requests whose `Accept` includes `application/json` but not `text/html` get JSON:

```json
{
  "success": false,
  "statusCode": 503,
  "message": "The service is temporarily unavailable.",
  "requestId": "req_8b111cf8890b",
  "retryAfter": 3
}
```

Everything else gets the error page. Both carry `Cache-Control: no-store`.

## What a page shows

Each error page shows the status code, a short label, a title, a description, one or two actions, and a reference strip with the request ID, the time in UTC and the path. The 500 and 503 pages add a collapsible details block that holds only the status, the error class or reason, and the request ID. Stack traces, SQL, secrets and file paths are never rendered.

Retry style actions reload the page only after a `GET`. After a `POST` they go back instead, so a form is never submitted twice by accident.

## Tracing an error

Every response carries an `X-Request-Id` header, and every error page and JSON error repeats it. The handler logs each unexpected error with its request ID, method and path, and the full error including the stack goes to the log file. To find what happened behind a reported reference:

```bash
grep req_8b111cf8890b logs/error-*.log
```

In Docker the logs live in the `logs` volume. See [deploy with Docker](/guides/deploy-with-docker/#logs).

## Throwing errors in route code

Routes throw Hono's `HTTPException` for client errors and let the handler render the response:

```ts
import { HTTPException } from "hono/http-exception";

// src/modules/auth/routes.tsx
throw new HTTPException(400, { message: "Malformed form body." });
```

The message is used for JSON clients. Pages always use the designed copy for the status.
