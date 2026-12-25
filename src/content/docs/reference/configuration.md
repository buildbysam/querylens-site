---
title: Configuration
description: Every environment variable QueryLens reads, its rules and its default.
---

QueryLens is configured with environment variables. `src/config.ts` validates all of them with Zod when the process starts; if anything is missing or invalid, it prints every problem and exits.

## Where values come from

For each variable the first source that defines it wins:

1. the real process environment
2. `.env.<NODE_ENV>.local`, for example `.env.development.local` or `.env.production.local`
3. `.env.local`
4. `.env`

`pnpm start` always sets `NODE_ENV=production`, so in a manual deployment it reads `.env.production.local`. In Docker, `compose.yaml` passes the values to the container as real environment variables. Start from the template with `cp .env.example .env`.

## Application variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | | `development`, `production` or `test`. In production, cookies are marked `Secure`, static files come from `dist/public` and logs go only to files. |
| `APP_ORIGIN` | Yes | | The exact origin users open, such as `https://querylens.example.com`. Unsafe requests from any other origin are rejected as CSRF. |
| `PORT` | Yes | | HTTP port, 1 to 65535. |
| `DATABASE_URL` | Yes | | Metadata database, `postgres://user:password@host:5432/database`. |
| `COOKIES_SECRET` | Yes | | Signs the session cookies. |
| `JWT_ACCESS_SECRET` | Yes | | Signs the 15 minute access tokens. |
| `JWT_REFRESH_SECRET` | Yes | | Signs the 7 day refresh tokens. |
| `ENCRYPTION_KEY` | Yes | | Encrypts monitored database passwords. Never change it once databases are registered. |
| `COLLECTION_INTERVAL_SECONDS` | No | `60` | Collection interval, 10 to 3600. |
| `SNAPSHOT_RETENTION_DAYS` | No | `0` | Deletes snapshots older than this many days, 0 to 3650. `0` keeps every snapshot. The cleanup runs at most once an hour; see [snapshot storage](/concepts/snapshot-storage/#growth). |
| `LOG_LEVEL` | No | | Accepted values `error` to `verbose`. Validated but currently not applied; see [known limitations](/reference/limitations/). |
| `LOG_FILE_PATH` | No | `logs` | Directory for log files. Must be an absolute path when set. |

## Secret rules

`COOKIES_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` and `ENCRYPTION_KEY` must each:

- be at least 48 characters long, and
- not contain any of the placeholder words `change`, `replace`, `random-string`, `your-secret`, `secret` or `password`.

Use a different random value for each:

```bash
openssl rand -base64 48
```

| Secret | What changing it does |
| --- | --- |
| `COOKIES_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Every existing session becomes invalid; users sign in again. |
| `ENCRYPTION_KEY` | Stored database passwords can no longer be decrypted and collection fails for every database with "Stored credentials can't be decrypted". There is no re-encryption tool. |

## Docker Compose variables

`compose.yaml` builds `DATABASE_URL` from the bundled database's settings and reads these as well:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `POSTGRES_PASSWORD` | Yes | | Password of the bundled metadata database. Keep it URL safe, because it is embedded in `DATABASE_URL`. |
| `POSTGRES_USER` | No | `querylens` | Metadata database user. |
| `POSTGRES_DB` | No | `querylens` | Metadata database name. |
| `HOST_PORT` | No | `8000` | Host port mapped to the container's port 8000. |
| `APP_ORIGIN` | No | `http://localhost:8000` | Must match the URL you open in the browser. |
| `LOG_LEVEL` | No | `info` | Passed through to the app. |

Inside the container, Compose fixes `NODE_ENV=production`, `PORT=8000` and `LOG_FILE_PATH=/app/logs`.

## Script variables

| Variable | Used by | Description |
| --- | --- | --- |
| `ADMIN_PASSWORD` | `scripts/create-admin.js` | Password for the new account. When set, the interactive prompt is skipped. |
| `DATABASE_URL` | `drizzle-kit` | Read from the environment only. Wrap commands in `pnpm exec dotenv run -f <file> --` to load it from a file. |

## Values set in code

Some limits are constants rather than variables:

| Setting | Value | Where |
| --- | --- | --- |
| Rate limit window | 15 minutes, 100 requests anonymous or 600 with a session cookie | `src/app.ts` |
| Sign in limit | 15 attempts per 30 minutes | `src/modules/auth/routes.tsx` |
| Databases collected in parallel | 4 | `src/modules/collector/service.ts` |
| Rows per view | 1000 | `src/modules/collector/views.ts` |
| Monitored database timeouts | 5 s connect, 10 s per statement | `src/shared/lib/pg-client.ts` |
| Health sample interval and history | 30 s, 40 samples | `src/modules/health/sampler.ts` |
| Health thresholds | 250 ms slow, 3 s timeout, 5 s drift | `src/modules/health/service.ts` |
| Readiness probe timeout | 2 s | `src/modules/health/probes.ts` |
| bcrypt cost | 15 | `src/shared/lib/password.ts` |
