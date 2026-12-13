---
title: Deploy with Docker
description: Run QueryLens in production with Docker Compose, update it, back it up and read its logs.
---

The repository ships a multi-stage `Dockerfile` and a hardened `compose.yaml`. This page covers running them in production. For the first start, follow the [quick start](/getting-started/quick-start/).

## Production checklist

- Put QueryLens behind a reverse proxy that terminates HTTPS, and set `APP_ORIGIN` to the public HTTPS origin, for example `https://querylens.example.com`. With `NODE_ENV=production` the session cookies are marked `Secure`, so they are only sent over HTTPS.
- Generate four different secrets, each at least 48 characters.
- Store `.env` safely, and back up `ENCRYPTION_KEY` together with the database. Without it, stored database passwords cannot be decrypted.
- Run a single instance.
- Check disk space: snapshots are never deleted automatically. See [snapshot storage](/concepts/snapshot-storage/#growth).

## Updating

```bash
git pull
docker compose build
docker compose up -d
docker compose ps
```

`up -d` runs `migrate` first and recreates `app` only after the migrations have succeeded. `docker compose ps` shows the app as `healthy` once `/healthz` answers. On stop, Compose sends `SIGTERM` and allows 20 seconds; QueryLens uses up to 10 of them to let a running collection finish.

## Backups

Back up the `pgdata` volume, or dump the metadata database. With the default user and database names:

```bash
docker compose exec db pg_dump -U querylens querylens > querylens-$(date +%F).sql
```

Keep the backup together with the `.env` file. A restored database is only useful with the same `ENCRYPTION_KEY`.

## Logs

In production the app writes logs to files only, as JSON lines, in the `logs` volume:

| File | Contents | Kept for |
| --- | --- | --- |
| `combined-<date>.log` | Everything at `info` and above, including the access log | 14 days |
| `error-<date>.log` | Errors only, with stack traces | 30 days |

Files rotate daily and at 20 MB. `docker compose logs app` stays quiet apart from the start up line. To read the files:

```bash
docker compose exec app sh -c 'tail -n 100 /app/logs/combined-$(date +%F).log'
```

Search for a request ID from an error page to find the matching entry.

## The images

The Dockerfile builds two images from the same digest-pinned `node:22-bookworm-slim` base:

```mermaid
flowchart LR
    base["base<br/>Node and pnpm"] --> toolchain["toolchain<br/>python3, make, g++"]
    toolchain --> deps["deps<br/>all dependencies"]
    toolchain --> prod["prod-deps<br/>production only"]
    deps --> build["build<br/>pnpm build"]
    prod --> runtime["runtime<br/>app image"]
    build --> runtime
    deps --> migrate["migrate<br/>one-off tasks"]
```

| Image | Contains | Used by |
| --- | --- | --- |
| `runtime` (`querylens-app`) | Compiled JavaScript in `dist/`, production dependencies, static assets and the alias loader. No TypeScript, no compilers, no dev packages. | The `app` service |
| `migrate` (`querylens-migrate`) | All dependencies, `drizzle/` and `scripts/create-admin.js` | The `migrate` service and one-off tasks |

Every stage uses the same base image, so bcrypt's native module, compiled in the toolchain stage, matches the runtime exactly. The runtime build ends with a smoke test that imports the whole application with production dependencies only, using placeholder values that exist only for that command. A missing package or asset fails the build instead of the deployment.

`.dockerignore` is an allowlist: it excludes everything, then lets in only the files the build needs. `.env` files, `.git` and local build output never enter the build context, and secrets are passed at run time, never baked into an image.

## Hardening

| Measure | Where |
| --- | --- |
| Runs as the unprivileged `node` user; application files are owned by root | Dockerfile |
| `HEALTHCHECK` on `/healthz` every 30 seconds | Dockerfile |
| Read-only root filesystem; only the `logs` volume and a `/tmp` tmpfs are writable | `compose.yaml` |
| All Linux capabilities dropped, `no-new-privileges` | `compose.yaml` |
| An init process reaps zombies and forwards signals | `compose.yaml` |
| Limited to 1 CPU and 512 MB of memory | `compose.yaml` |
| The metadata database is not published to the host | `compose.yaml` |

Scan the images before deploying, for example with `docker scout cves querylens-app` or `trivy image querylens-app`.

## Using an external metadata database

To use a managed PostgreSQL instead of the bundled `db` service, set `DATABASE_URL` for the `app` and `migrate` services to your server and remove `db` and the `depends_on` entries that point at it. QueryLens needs a database where it can create four tables.
