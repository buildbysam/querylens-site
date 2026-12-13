---
title: Request pipeline
description: The middleware every request passes through, in order, and what each step decides.
---

`createApp()` in `src/app.ts` registers the middleware in a fixed order. The order matters: cheap checks and public endpoints come first, and anything that needs the database comes last.

```mermaid
flowchart TD
    req["Request"] --> rid["Request ID<br/>req_ + 12 hex characters"]
    rid --> probe{"/healthz or /readyz?"}
    probe -->|yes| probeRes["Status JSON"]
    probe -->|no| static{"Static asset?<br/>/css /js /images /favicon"}
    static -->|yes| file["Serve file"]
    static -->|no| csrf["CSRF origin check<br/>unsafe methods only"]
    csrf --> rate["Rate limit<br/>100 or 600 per 15 min"]
    rate --> log["Access log"]
    log --> headers["Secure headers"]
    headers --> jsx["JSX renderer<br/>skipped for /api"]
    jsx --> public{"Public route?<br/>/ /login /auth/*"}
    public -->|yes| handler["Route handler"]
    public -->|no| auth["Session check<br/>silent token refresh"]
    auth -->|"no session"| deny["Redirect to /login,<br/>401 JSON or 401 page"]
    auth -->|session| handler
    handler -.->|throws| err["onError: designed page or JSON"]
```

## The steps

| Order | Step | What it does |
| --- | --- | --- |
| 0 | `onError` and `notFound` | Registered first so that any failure in any later step becomes a designed error page or JSON error. See [error handling](/concepts/error-handling/). |
| 1 | Request ID | Generates `req_` followed by 12 hex characters and sends it as `X-Request-Id`. IDs sent by the client are ignored. |
| 2 | Probes | `/healthz` and `/readyz` answer here, before anything that could fail or be rate limited. |
| 3 | Static files | `/css`, `/js`, `/images` and `/favicon` are served from `public/` in development and `dist/public/` in production. The folder list is `STATIC_DIRS` in `src/shared/views/assets.ts`. |
| 4 | `/favicon.ico` | Redirects permanently to `/favicon/favicon.png` for browsers that ignore the `<link rel="icon">`. |
| 5 | CSRF | Checks the `Origin` header of unsafe requests. |
| 6 | Rate limit | Counts requests per client address. |
| 7 | Access log | Logs method, path, status and timing through Winston. |
| 8 | Secure headers | Hono's `secureHeaders()` sets the frame, content type, referrer and cross-origin policy headers. |
| 9 | JSX renderer | Makes `c.render()` available to page routes. Paths under `/api` skip it. |
| 10 | Public routes | `GET /` (redirects to `/app/databases`), `GET /login`, `POST /auth/login` and `POST /auth/logout`. |
| 11 | Session check | `authMiddleware` resolves the signed-in user or refuses the request. |
| 12 | Protected routes | Pages, `/api/databases`, the snapshot API and `/health`. |

## CSRF protection

`GET`, `HEAD` and `OPTIONS` pass straight through. Every other method must send an `Origin` header whose origin equals `APP_ORIGIN` exactly. A missing header, a malformed one or a different origin returns `403`. As a second line of defence, a `Sec-Fetch-Site` header with any value other than `same-origin` or `none` is also refused.

Browsers add both headers automatically, so forms and `fetch` calls from the app itself just work. The practical consequence is that `APP_ORIGIN` has to match the URL people actually use, scheme and port included.

## Rate limiting

Requests are counted per client address over a 15 minute window:

| Client | Limit |
| --- | --- |
| No session cookie | 100 requests |
| Has an `access_token` or `refresh_token` cookie | 600 requests |

The cookie only raises the ceiling; it is still verified later by the session check. Probes and static files are registered before the limiter and never count. Sign in has its own stricter limit of 15 attempts per 30 minutes.

When a limit is exceeded the response is `429` with a `Retry-After` header, and the 429 page counts down until the client may try again.

The client address is the TCP peer address of the connection. Behind a reverse proxy every request appears to come from the proxy. See [known limitations](/reference/limitations/).

## Session check

`authMiddleware` first looks for a valid access token whose session row still exists. If there is none, it tries to rotate the refresh token. The details are in [authentication and sessions](/concepts/authentication/).

Without a session, what happens depends on what the client asked for:

| Request | Response |
| --- | --- |
| Path under `/api`, or `Accept` includes `application/json` but not `text/html` | `401` with `{ "error": "Unauthorized" }` |
| `GET` or `HEAD` page request | `302` to `/login?next=<path>` |
| Any other page request, such as a form post | The 401 error page, with a sign in button that returns to the page |

The same JSON or HTML decision, `wantsJson()` in `src/shared/middleware/auth.ts`, is used by the error handler, so a client always gets errors in the format it asked for.
