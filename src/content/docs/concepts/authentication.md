---
title: Authentication and sessions
description: How sign in works, how sessions are kept alive with rotating refresh tokens, and how stolen tokens are rejected.
---

Every page and data endpoint requires a signed-in user, except the sign in page itself, static files and the two probes. There is no sign up and no roles; every account can do everything.

## Accounts

Accounts are created by an operator with `scripts/create-admin.js`. It validates the name, email and password, hashes the password with bcrypt at cost 15 and inserts the user. See [manage users](/guides/manage-users/).

## Signing in

`POST /auth/login` takes an email and password from a form.

1. The body is validated. A malformed email returns the sign in page with a message.
2. The user is looked up by email and the password is checked against its bcrypt hash.
3. If no user has that email, the password is still checked against a dummy hash. A missing account therefore takes as long as a wrong password, so response times do not reveal which emails exist.
4. On success a session row is created, both cookies are set and the browser is redirected to `next` or `/app/databases`.

Sign in has its own limit of 15 attempts per 30 minutes per client address, on top of the general rate limit.

## Sessions and tokens

A session is one row in the `sessions` table plus two cookies:

| Cookie | Contents | Lifetime |
| --- | --- | --- |
| `access_token` | JWT with the user ID (`sub`) and `sessionId`, signed with `JWT_ACCESS_SECRET` | 15 minutes |
| `refresh_token` | JWT with the user ID, `sessionId` and a unique `jti`, signed with `JWT_REFRESH_SECRET` | 7 days |

Both cookies are signed with `COOKIES_SECRET` and set `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` when `NODE_ENV=production`. The session row stores only a SHA-256 hash of the current refresh token.

## How a request is authenticated

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as authMiddleware
    participant D as Metadata DB
    B->>A: request with cookies
    alt access token valid
        A->>D: session exists and has not expired?
        D-->>A: user
    else access token missing or expired
        A->>A: verify refresh token signature
        A->>D: UPDATE session SET new hash<br/>WHERE id and hash match and not expired
        alt one row updated
            D-->>A: session
            A-->>B: new access and refresh cookies
        else no row updated
            A-->>B: no session
        end
    end
    A->>A: continue to the route
```

A valid access token is not enough on its own: its session row must still exist and must not have expired. Signing out therefore takes effect immediately, even for an access token with minutes left.

## Refresh token rotation

When the access token is missing or expired, the middleware rotates the refresh token:

1. It verifies the refresh token's signature and reads the user and session IDs.
2. It creates a new refresh token. Each one carries a random `jti`, so no two are ever equal.
3. It updates the session row in a single statement, replacing the stored hash and extending `expires_at` by seven days, but only where the session ID, user ID **and the hash of the old token** all match and the session has not expired.
4. If exactly one row changed, it sets new access and refresh cookies. Otherwise the request has no session.

Every refresh token works exactly once. If an attacker copies a refresh token and uses it, the real user's next rotation fails (or the attacker's does, whichever comes second) because the stored hash has already moved on. Because the check and the update are one statement, two requests racing with the same token cannot both win.

The session slides: as long as someone uses QueryLens at least once every seven days, they stay signed in.

## Database errors are not sign-outs

Token problems (bad signature, expired, already used) mean "no session". Database errors are different: they propagate, and the error handler turns them into a 503 page. A metadata database outage does not log everybody out or send them to the sign in page.

## Signing out

`POST /auth/logout` verifies the refresh cookie, deletes its session row, clears both cookies and redirects to `/login`. An invalid or expired cookie is simply cleared.

## The return path

After signing in, the user goes back to the page they asked for, carried in `next`. Only same-origin relative paths are accepted. Values such as `//host`, `/\host`, absolute URLs, `/login` and anything under `/auth/` fall back to `/app/databases`, so `next` cannot be used to redirect somewhere else.

When a form post fails with 401, the error page's sign in button uses the page in the same-origin `Referer` as `next`, so the user returns to the form instead of to a URL that only accepts posts.
