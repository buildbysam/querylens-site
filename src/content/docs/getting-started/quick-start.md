---
title: Quick start
description: Run QueryLens with Docker Compose, create the first account and open the app.
---

Docker Compose is the quickest way to run QueryLens. The bundled `compose.yaml` starts a PostgreSQL 17 instance for QueryLens's own data, applies the database migrations, then starts the application.

## Requirements

- Docker with the Compose plugin
- `openssl`, or any other way to generate random strings
- A copy of the QueryLens repository

```bash
git clone https://github.com/buildbysam/querylens.git
cd querylens
```

## 1. Configure

Copy the template and open it in an editor:

```bash
cp .env.example .env
```

Fill in the Docker Compose section:

| Variable | What to put there |
| --- | --- |
| `POSTGRES_PASSWORD` | Password for the bundled metadata database. Keep it URL safe, because it ends up inside a connection URL. |
| `COOKIES_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ENCRYPTION_KEY` | Four different random values, each at least 48 characters. |
| `APP_ORIGIN` | The exact URL you will open in the browser, for example `http://localhost:8000`. |

Generate each secret separately:

```bash
openssl rand -base64 48
```

The secrets are checked when the app starts. A value that is too short or contains a placeholder word such as `change`, `secret` or `password` stops the process with a clear message. The full list of variables is in the [configuration reference](/reference/configuration/).

:::caution[Keep `ENCRYPTION_KEY` safe]
Registered database passwords are encrypted with a key derived from `ENCRYPTION_KEY`. If you change it later, QueryLens can no longer decrypt them and collection fails for every database. Back it up together with the database.
:::

## 2. Build and start

```bash
docker compose up --build -d
```

Compose starts three services in order:

| Service | What it does |
| --- | --- |
| `db` | PostgreSQL 17 holding QueryLens's own data, stored in the `pgdata` volume. It is not published to the host. |
| `migrate` | Applies the migrations in `drizzle/` and exits. It is built from the `migrate` stage of the Dockerfile. |
| `app` | QueryLens itself, published on port 8000 (or `HOST_PORT`). It starts only after `migrate` has succeeded. |

`docker compose ps` shows the app as `healthy` once its liveness probe answers.

## 3. Create the first account

Accounts are created from the command line. The setup scripts live in the `migrate` image, not in the app image, so run the command in a one-off container from it:

```bash
docker compose run --rm migrate node scripts/create-admin.js --name "Ada Lovelace" --email ada@example.com
```

The script asks for the password twice without echoing it. Passwords need 8 to 20 characters with an upper case letter, a lower case letter, a digit and a special character.

## 4. Sign in

Open `http://localhost:8000` and sign in with the account you just created. Then follow [first run](/getting-started/first-run/) to register a database.

## Where to go next

- [Monitored database access](/getting-started/monitored-databases/) explains which PostgreSQL role QueryLens should use.
- [Deploy with Docker](/guides/deploy-with-docker/) covers updates, backups and the image hardening.
