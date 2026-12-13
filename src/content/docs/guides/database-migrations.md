---
title: Database migrations
description: Change the metadata schema with Drizzle and apply migrations locally and in Docker.
---

The metadata schema is defined in one file, `src/shared/db/schema.ts`. Migrations are SQL files generated from it by `drizzle-kit` and stored in `drizzle/`.

## Existing migrations

| Migration | Creates |
| --- | --- |
| `20261103135916_create users and sessions tables` | `users`, `sessions` |
| `20261117091822_create databases and snapshots tables` | `databases`, `snapshots` and the snapshot index |

## Changing the schema

```bash
# 1. edit src/shared/db/schema.ts

# 2. generate the SQL; no database connection is needed
pnpm exec drizzle-kit generate --name "add retention setting"

# 3. read the generated drizzle/<timestamp>_<name>/migration.sql

# 4. apply it to your development database
pnpm exec dotenv run -f .env.development.local -- drizzle-kit migrate
```

`drizzle-kit` reads `DATABASE_URL` from the environment only, not from the `.env` files the app uses, which is why the command is wrapped in `dotenv run`.

Always read the generated SQL before applying it. `drizzle-kit` cannot tell a renamed column from a dropped one plus a new one, and a drop loses data.

## Applying migrations in Docker

The `migrate` service applies pending migrations every time you run `docker compose up`, and the app only starts once it has succeeded. To run it by hand:

```bash
docker compose run --rm migrate
```

## Applying migrations in a manual deployment

```bash
pnpm exec dotenv run -f .env -- drizzle-kit migrate
```

Run it before starting the new version of the app.

## Rules

- Never edit a migration that has been applied anywhere. Add a new one instead.
- Keep migrations backwards compatible where you can, so the old version keeps working while the migration runs.
- Commit the generated files in `drizzle/` together with the schema change.
