---
title: Local development
description: Run QueryLens from source with hot reload, against your own PostgreSQL.
---

Running from source gives you a server that restarts on every change and a Tailwind watcher that rebuilds the stylesheet as you edit templates.

## Requirements

| Requirement | Notes |
| --- | --- |
| Node.js | Version 22 or later. |
| pnpm | Version 11. The exact version is pinned in `packageManager` in `package.json`. |
| PostgreSQL | One instance for QueryLens's own data. QueryLens creates four tables in it. |
| A database to monitor | Any PostgreSQL instance you can reach. The metadata database works for a first try. |

## Steps

```bash
# install dependencies
pnpm install

# create your local configuration
cp .env.example .env.development.local
```

Edit `.env.development.local`. Set `NODE_ENV=development`, `PORT`, `APP_ORIGIN` (for example `http://localhost:8000`), `DATABASE_URL` pointing at your PostgreSQL, and the four secrets. The [configuration reference](/reference/configuration/) describes each one.

Apply the migrations. `drizzle-kit` reads `DATABASE_URL` only from the environment, so load the file with `dotenv`:

```bash
pnpm exec dotenv run -f .env.development.local -- drizzle-kit migrate
```

Create an account and start the server:

```bash
pnpm create-admin --name "Ada Lovelace" --email ada@example.com
pnpm dev
```

The app is now on `http://localhost:<PORT>`.

## What `pnpm dev` runs

`pnpm dev` starts two processes side by side:

- `tsx watch src/index.ts`, which restarts the server whenever a source file changes
- the Tailwind CLI in watch mode, which writes `public/css/styles.css` whenever a class name changes in `src/` or `public/js/`

Use `pnpm dev:hono` if you only need the server. Client modules in `public/js` need no build step; reload the page to pick up changes.

## How configuration files are found

Variables are read from three files. For each variable the first file that defines it wins, and real environment variables override all of them:

1. `.env.<NODE_ENV>.local`, for example `.env.development.local`
2. `.env.local`
3. `.env`

The whole configuration is validated with Zod at start up. A missing or invalid value stops the process with a list of every problem, so you never get a half configured server.

## Useful commands

| Command | Purpose |
| --- | --- |
| `pnpm typecheck` | Type check sources and scripts with `tsc --noEmit`. |
| `pnpm format` | Format everything with Prettier and the Tailwind class sorting plugin. |
| `pnpm build` and `pnpm start` | Build and run the production version locally. See [manual deployment](/guides/manual-deployment/). |

The full list is in [scripts and project structure](/reference/scripts-and-structure/).
