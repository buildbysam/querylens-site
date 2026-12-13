---
title: Manual deployment
description: Build QueryLens with pnpm and run it under your own process supervisor.
---

If you would rather not use Docker, build QueryLens on the target machine and run it under a supervisor such as systemd.

## Build and start

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm exec dotenv run -f .env -- drizzle-kit migrate
pnpm start
```

## What `pnpm build` does

`scripts/build.js` produces a self-contained `dist/`:

```mermaid
flowchart LR
    clean["Empty dist/"] --> tsc["tsc -p tsconfig.build.json<br/>src/ to dist/"]
    tsc --> css["Tailwind --minify<br/>dist/public/css/styles.css"]
    css --> copy["Copy public/js, images, favicon<br/>to dist/public/"]
```

It starts by deleting `dist/`, so files removed from `src/` never linger. If `public/js`, `public/images` or `public/favicon` is missing, the build fails with a message naming it, because the app needs all three at run time.

## What `pnpm start` does

```bash
NODE_ENV=production node --enable-source-maps --import ./scripts/register-aliases.js dist/index.js
```

- **`NODE_ENV=production`** is always set, so configuration is read from the real environment, then `.env.production.local`, `.env.local` and `.env`. A `NODE_ENV` written inside those files is ignored.
- **`--import ./scripts/register-aliases.js`** registers a small module resolution hook. The compiled code still imports `@/shared/...`; the hook in `scripts/alias-hooks.js` maps every `@/` import to `dist/`.
- **Static files** are served from `dist/public` in production.

## Running under systemd

QueryLens handles `SIGTERM` itself: it closes the HTTP server, stops the health sampler, waits up to 10 seconds for a running collection, closes the database pool and exits. Give the supervisor a stop timeout above 10 seconds. A minimal unit:

```ini
[Unit]
Description=QueryLens
After=network-online.target

[Service]
WorkingDirectory=/opt/querylens
ExecStart=/usr/bin/pnpm start
Restart=on-failure
TimeoutStopSec=20
User=querylens

[Install]
WantedBy=multi-user.target
```

Adjust the paths to your installation. Keep `.env` readable only by the service user.

## Logs

Logs go to `LOG_FILE_PATH` (default `logs`, relative to the working directory; it must be an absolute path when set). In production nothing is written to the console except the start up and shutdown lines. See [deploy with Docker](/guides/deploy-with-docker/#logs) for the file names and retention.

## Updating

```bash
git pull
pnpm install --frozen-lockfile
pnpm build
pnpm exec dotenv run -f .env -- drizzle-kit migrate
systemctl restart querylens
```
