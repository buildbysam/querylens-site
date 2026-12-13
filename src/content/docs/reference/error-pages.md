---
title: Error pages
description: The seven designed error pages, when each appears and what it offers.
---

Every failure a browser can see is one of seven designed pages, rendered by `src/modules/pages/ErrorPage.tsx` in the standalone layout. API clients get the equivalent [JSON error](/reference/http-api/#errors). How errors reach these pages is described in [error handling](/concepts/error-handling/).

| Status | Label | Typical cause | Primary action | Secondary action |
| --- | --- | --- | --- | --- |
| 400 | Bad request | A malformed request body | Go back | Copy request ID |
| 401 | Unauthorized | A form post without a session | Sign in, returning to the page | Go back |
| 403 | Forbidden | A missing or foreign `Origin` header | Go to dashboard | Go back |
| 404 | Not found | An unknown path | Go to dashboard | Go back |
| 429 | Too many requests | A rate limit was exceeded | Try again, disabled until the `Retry-After` countdown ends | Go back |
| 500 | Internal server error | An unexpected error | Reload page | Copy request ID |
| 503 | Service unavailable | The metadata database cannot be reached | Retry, automatic after 3 seconds | Check status page |

Other statuses use the nearest page: any other 4xx shows the 400 page and any other 5xx shows the 500 page.

## What every page shows

- the status code and its label
- a title and a short description in plain language
- the actions above
- a reference strip with the **request ID**, the **time** in UTC and the **path**

The 500 and 503 pages also have a collapsible **Details** block. It holds only the status, the error class or reason, and the request ID. Stack traces, SQL, secrets and file paths are never shown.

## Behaviour

- **Retry after a form post.** Retry style actions reload only when the failed request was a `GET`. After a `POST` they go back instead, so a form is never submitted twice.
- **429 countdown.** The page counts down the seconds from `Retry-After` and enables **Try again** at zero.
- **503 auto retry.** The page reloads by itself after 3 seconds, so it clears on its own once the database is back.
- **No caching.** Error responses carry `Cache-Control: no-store`.

## Finding the cause

Every unexpected error is logged with its request ID, method and path. Search the error log for the ID shown on the page:

```bash
grep req_8b111cf8890b logs/error-*.log
```
