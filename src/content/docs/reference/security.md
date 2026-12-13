---
title: Security model
description: How QueryLens protects credentials, sessions and monitored databases, and what operators need to do.
---

QueryLens holds credentials for databases that matter to you, so its design starts from two promises: it never writes to a monitored database, and it never reveals a credential.

## Read-only monitoring

Every session to a monitored database is opened with `default_transaction_read_only=on`. This is enforced by PostgreSQL, not by QueryLens: any write fails with SQLSTATE `25006`. Sessions also have a 5 second connect timeout and a 10 second statement timeout, and are closed after every use. Only registered databases are ever contacted.

Use a dedicated role with `pg_monitor` and nothing more. See [monitored database access](/getting-started/monitored-databases/).

## Credential protection

| Item | Protection |
| --- | --- |
| Registered database passwords | AES-256-GCM with a fresh 96 bit IV for every value and an authentication tag. The key is derived from `ENCRYPTION_KEY` with HKDF-SHA256. Stored as `v1.<iv>.<tag>.<ciphertext>`. Decrypted only immediately before connecting; tampered values are rejected. |
| Account passwords | bcrypt at cost 15. |
| Refresh tokens | Only a SHA-256 hash is stored. |
| Session cookies | Signed with `COOKIES_SECRET`; `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` in production. |

Database passwords are never selected by a read path, returned by an endpoint, rendered in a page or written to a log. The `v1` prefix leaves room for a future format.

## Sessions

Access tokens last 15 minutes and refresh tokens 7 days. Every refresh token can be used exactly once: it is rotated on use, and the rotation only succeeds if the stored hash still matches. A copied token stops working as soon as either party uses it. Signing out deletes the session row, which also invalidates any access token for it. The full flow is in [authentication and sessions](/concepts/authentication/).

## Request protection

| Protection | Implementation |
| --- | --- |
| CSRF | Unsafe methods need an `Origin` equal to `APP_ORIGIN`; cross-site `Sec-Fetch-Site` values are refused. Cookies are also `SameSite=Lax`. |
| Rate limiting | 100 requests per 15 minutes without a session cookie, 600 with one; sign in limited to 15 attempts per 30 minutes. |
| Account enumeration | Unknown emails are checked against a dummy hash, so they take as long as wrong passwords. |
| Open redirects | `next` accepts only same-origin relative paths. |
| Security headers | Hono's `secureHeaders()` sets frame, content type, referrer and cross-origin policies. |
| Embedded data | JSON embedded in pages escapes `<`, U+2028 and U+2029, so it cannot break out of its script block. |
| Request tracing | Request IDs are generated on the server; client-supplied IDs are ignored. |

## What is never shown

- Connection errors are reduced to fixed reasons such as "Authentication failed". Raw server messages and connection strings never leave the server.
- The health payload replaces secret-looking keys with `••••`.
- Error pages show only the status, request ID, time and path, plus a short reason on 500 and 503.

## Container hardening

The runtime image contains no sources, compilers or dev packages and runs as the unprivileged `node` user with root-owned application files. `compose.yaml` adds a read-only root filesystem, drops all Linux capabilities, sets `no-new-privileges` and limits CPU and memory. Secrets are injected at run time and never stored in an image; `.dockerignore` is an allowlist, so `.env` files cannot enter the build context. See [deploy with Docker](/guides/deploy-with-docker/#hardening).

## Operator checklist

- Serve QueryLens over HTTPS and set `APP_ORIGIN` to the HTTPS origin.
- Use four different random secrets. Rotating `COOKIES_SECRET` or a JWT secret signs everybody out, which is a quick response to a suspected leak.
- Never rotate `ENCRYPTION_KEY` once databases are registered; there is no re-encryption tool.
- Back up `ENCRYPTION_KEY` together with the metadata database.
- Create accounts only for people who should see every monitored database. There are no roles.
- Run a single instance; rate limits and status live in memory.
- Do not expose the metadata database to the network. The bundled Compose setup keeps it internal.
