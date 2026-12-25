---
title: Introduction
description: What QueryLens is, what it collects, and how the documentation is organised.
---

QueryLens is a self-hosted web application for watching the performance statistics of PostgreSQL databases. You register a database once. From then on QueryLens connects to it on a fixed interval, reads PostgreSQL's built-in statistics views and stores each result as an immutable snapshot. The web interface turns those snapshots into a dashboard for each database, with headline figures, charts and short tables in plain language.

Every connection QueryLens makes to a monitored database is read-only. Sessions are opened with `default_transaction_read_only=on`, so PostgreSQL itself refuses any write, whatever the code tries to do.

## What you get

| Area | What it does |
| --- | --- |
| Database registration | Add a PostgreSQL connection, test it before saving, store the password encrypted. |
| Scheduled collection | Read five statistics views from every registered database every 60 seconds by default. |
| Raw storage | Keep each view's rows for the registered database exactly as PostgreSQL returned them, column order included. |
| Dashboard | Read a database's connections, transactions, cache use, tables, indexes and slowest queries as figures, charts and short tables that refresh every 30 seconds. Only the selected database's statistics appear. |
| Platform health | A page that reports on QueryLens itself: its metadata database, the collector and the scheduler. |
| Error handling | Seven designed error pages and matching JSON errors, each carrying a request ID you can find in the logs. |

The pages in the application are the sign in page (`/login`), the database list (`/app/databases`), the dashboard (`/app/snapshots`), platform health (`/health`) and the error pages.

## What it is not

QueryLens deliberately stays small. It has no query playground, no schema explorer, no alerting, no replication monitoring and no export. There is no self-service sign up: an operator creates accounts from the command line. It never modifies a monitored database and is not a replacement for database administration tools.

If you need any of those, QueryLens is probably a complement to your tooling rather than a replacement for it.

## Who it is for

Developers and database administrators who want one place to look at the operational state of several PostgreSQL databases without running diagnostic queries by hand, and who prefer to host that place themselves.

## How it is built

| Layer | Technology |
| --- | --- |
| Runtime | Node.js 22 or later, TypeScript (run with `tsx` in development, compiled to `dist/` for production) |
| HTTP | Hono 4 on `@hono/node-server` |
| Views | Hono JSX rendered on the server, Tailwind CSS v4, Alpine.js 3 for the few interactive parts |
| Storage | PostgreSQL, accessed through Drizzle ORM and `pg` |
| Validation | Zod |
| Authentication | JWTs signed with `jose`, kept in signed HTTP-only cookies; bcrypt password hashes |
| Logging | Winston with daily rotated files |
| Packaging | pnpm, Docker and Docker Compose |

Everything runs in a single Node.js process. The [architecture overview](/concepts/architecture/) explains how the parts fit together.

## How these docs are organised

- **Getting started** takes you from nothing to a running instance with a registered database.
- **How it works** explains the internals: the request pipeline, the collector, storage, sessions, health checks and the front end.
- **Guides** cover everyday tasks, extending QueryLens and deploying it.
- **Reference** lists configuration variables, HTTP endpoints, tables, error pages and project conventions.

Start with the [quick start](/getting-started/quick-start/) if you want to run it with Docker, or [local development](/getting-started/local-development/) if you want to work on the code.
