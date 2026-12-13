---
title: Add a feature module
description: The conventions for adding routes, logic, tables and pages as a new module.
---

QueryLens is organised by feature. A new capability gets its own folder under `src/modules/`, owns its routes and logic, and talks to other modules only through their exported functions.

:::note
QueryLens is intentionally small. Before adding a feature, check that it fits the scope described in the [introduction](/getting-started/introduction/#what-it-is-not).
:::

## 1. Create the module

```text
src/modules/<feature>/
├── routes.ts     Hono router (routes.tsx if it renders JSX)
├── service.ts    logic and database access
└── types.ts      types shared by the routes and the service
```

Keep routes thin: validate input with Zod, call the service, return JSON or render a page. Put database access and rules in the service.

## 2. Add tables, if you need them

Add tables to `src/shared/db/schema.ts`, the single source of truth for the metadata schema, and generate a migration. See [database migrations](/guides/database-migrations/). All metadata access goes through the pool in `src/shared/db/client.ts`.

## 3. Add a page, if you need one

Create the page component in `src/modules/pages/` and compose it from the shared components in `src/shared/views/components/`. Pass all data in as props from the route; components never fetch.

For interactive behaviour:

1. Write a factory function in `public/js/features/<feature>/`. It must not import Alpine.
2. Create an entry in `public/js/pages/` that registers the factory with `Alpine.data()`.
3. Add the entry to `PAGE_SCRIPTS` in `src/shared/views/assets.ts` and pass its key to the layout's `script` prop.
4. Reference the component from JSX with `x-data={alpineData("name", options)}`.

Use only the Midnight Teal token utilities for styling (`bg-surface`, `text-text-muted`, `bg-brand-600` and so on). Hex colours in JSX are not used anywhere in the codebase. See the [design system](/reference/design-system/).

## 4. Mount the router

Mount the router in `createApp()` in `src/app.ts`. Mount it **after** `app.use(authMiddleware)` unless it must be public:

```ts
app.use(authMiddleware);
app.route("/", pages);
app.route("/api/databases", databasesApi);
app.route("/api", snapshotsApi);
app.route("/health", health);
app.route("/api/feature", featureApi); // new
```

Routes under `/api` automatically get JSON errors and skip the JSX renderer.

## 5. Throw, don't render, errors

Throw `HTTPException` with the right status for client errors and let the global handler render the designed page or JSON. Never return a hand-made error page. See [error handling](/concepts/error-handling/).

## Conventions checklist

| Convention | Why |
| --- | --- |
| Use other modules only through exports | Modules stay replaceable and their internal state stays private. |
| No data fetching in JSX | Pages are easy to follow from the route alone. |
| Server first | Use Alpine only where a page cannot work without it. |
| No inline scripts | Client code lives in `public/js` modules. |
| Never log or return credentials | Same rule as the rest of the codebase. |
| Never write to monitored databases | Sessions are read-only, and features must not depend on writes. |

Run `pnpm typecheck` and `pnpm format` before committing.
