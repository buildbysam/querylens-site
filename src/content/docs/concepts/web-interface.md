---
title: Web interface
description: Server-rendered pages, the small amount of Alpine.js on top, and how client modules are loaded.
---

The interface is rendered on the server with Hono JSX. Alpine.js adds behaviour where a page needs it: dropdowns, modals, the register form, the snapshot viewer's polling and the health page's auto refresh. There is no client-side router and no bundler.

## Pages and layouts

| Page            | Route            | Layout             | Component                         |
| --------------- | ---------------- | ------------------ | --------------------------------- |
| Sign in         | `/login`         | `AuthLayout`       | `modules/pages/LoginPage.tsx`     |
| Databases       | `/app/databases` | `AppLayout`        | `modules/pages/DatabasesPage.tsx` |
| Snapshots       | `/app/snapshots` | `AppLayout`        | `modules/pages/SnapshotsPage.tsx` |
| Platform health | `/health`        | `AppLayout`        | `modules/pages/HealthPage.tsx`    |
| Error pages     | any failure      | `StandaloneLayout` | `modules/pages/ErrorPage.tsx`     |

The layouts live in `src/shared/views/layouts/`:

| Layout             | What it renders                                                                                                                                             |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Document`         | The `<html>` and `<head>`: JetBrains Mono from Google Fonts, the favicon, `/css/styles.css`, and the page's script modules.                                 |
| `AppLayout`        | A 56 px sticky top bar, a 240 px sidebar (icons only from 768 to 1023 px, a drawer below 768 px), the content area up to 1440 px wide and the toast region. |
| `AuthLayout`       | A centred column on the app background.                                                                                                                     |
| `StandaloneLayout` | The logo and a centred 520 px column, used by error pages.                                                                                                  |

Pages are thin. A route loads the data and passes it to the page component, which composes shared components from `src/shared/views/components/`. Components never fetch data.

## Client modules

All client code is plain JavaScript in `public/js/`, served as ES modules exactly as written. Pages contain no inline scripts.

```text
public/js/
├── app.js            loaded on every page: registers shared components, starts Alpine
├── vendor/alpine.js  the only place Alpine is imported, pinned to 3.14.9
├── lib/              helpers without Alpine: dom.js, http.js, time.js
├── components/       shared components: app-shell, copyable, dropdown, modal, password-reveal, toasts
├── features/         page behaviour, one folder per feature
└── pages/            one entry per page, registers that page's components
```

Files in `components/` and `features/` export plain factory functions and never import Alpine. Only `app.js` and the entries in `pages/` register them, which keeps every factory easy to read on its own.

```mermaid
sequenceDiagram
    participant H as HTML document
    participant A as /js/app.js
    participant P as /js/pages/snapshots.js
    participant AL as Alpine
    H->>A: script type=module
    A->>AL: Alpine.data(shared components)
    H->>P: script type=module
    P->>AL: Alpine.data("snapshotViewer", ...)
    Note over H: modules finish before DOMContentLoaded
    H->>A: DOMContentLoaded
    A->>AL: Alpine.start()
    AL->>H: initialise every x-data element
```

Module scripts run in document order and all finish before `DOMContentLoaded`. `app.js` waits for that event before calling `Alpine.start()`, so every component on the page is registered by the time Alpine looks for it.

The page entry is chosen by the layout's `script` prop, which takes a key of `PAGE_SCRIPTS` in `src/shared/views/assets.ts`. Shared modules are `modulepreload`ed so the browser fetches them in parallel.

### Passing server data

Server values reach a component as arguments in its `x-data` attribute, built with `alpineData()`. The databases page, for example, passes this to the register modal, which uses it as the modal body's `x-data`:

```tsx
bodyData={alpineData("registerDatabase", { modalId: MODAL_ID, openOnLoad })}
```

`alpineData()` turns the name and arguments into a call expression, `registerDatabase({"modalId":"register-database","openOnLoad":false})`, with each argument passed through `JSON.stringify`. JSX escapes it as an attribute value. Large initial data, such as the snapshot rows, goes into a `<script type="application/json">` block instead, with `<`, U+2028 and U+2029 escaped.

## Snapshot polling

```mermaid
flowchart LR
    render["Server renders the page<br/>with the latest snapshot"] --> table["Alpine renders the table"]
    table --> wait{"30 s passed and<br/>tab visible?"}
    wait -->|yes| fetch["GET /api/snapshots/latest<br/>?database&view"]
    fetch --> swap["Replace rows in place"]
    swap --> wait
    manual["Refresh button or view change"] --> fetch
```

The viewer never polls while the tab is hidden. When the tab becomes visible again and 30 seconds have passed since the last fetch, it fetches straight away. If a fetch fails, the data already on screen stays visible with a retry message. Polling only reads stored snapshots; it never starts a collection.

## Columns from data

The viewer has no per-view configuration. `features/snapshots/columns.js` derives the table from the payload:

- **Columns** are the keys of the first row, in order, so the table follows the view's own column order.
- **Headers** are the keys in title case: `xact_commit` becomes "Xact Commit".
- **Numeric columns** are those whose first non-null value (looking at up to 50 rows) is a number or numeric text. They are right aligned with tabular figures.
- **Null** shows as `-`; arrays and objects show as JSON.

| State                                 | Shown when                                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------------------- |
| Table                                 | The latest snapshot of the view has rows.                                                   |
| "This view returned no rows"          | The latest snapshot is empty.                                                               |
| Skeleton                              | A different view is loading.                                                                |
| "No snapshots collected yet"          | The database has no snapshots at all.                                                       |
| "View not available on this database" | Other views exist but not this one, for example `pg_stat_statements` without the extension. |
| "Couldn't load snapshots." with Retry | A fetch failed.                                                                             |

## In-place refresh

The databases page (after registering) and the health page (every 30 seconds) refresh by fetching their own HTML and replacing one region of the DOM, `#databases-region` and `#health-live`. The server stays the only place markup is produced. The health page skips the swap while a modal is open, so a dialog never disappears under the cursor.

## Icons and assets

Icons are separate SVG files in `public/images/icons/`. The `Icon` component reads them all once at start up and inlines their paths, so they inherit the surrounding text colour. A missing or malformed icon stops start up rather than rendering a blank space. Every public path the server uses (stylesheet, fonts, logo, favicon, scripts and static folders) is defined once in `src/shared/views/assets.ts`.

The colours, type and components are described in the [design system](/reference/design-system/).

## Accessibility

- A 2 px focus ring in `brand-400` with a 2 px offset on every focusable element.
- Status is always a dot, a label and a colour, never colour alone. Regions that update use `role="status"` and `aria-live="polite"`.
- Modals trap focus, close on Esc, focus their first field and return focus to the trigger.
- Decorative icons are hidden from assistive technology; icon-only buttons have labels.
- Form errors use `aria-invalid` and `aria-describedby`; the sign in error uses `role="alert"`.
- A "Skip to content" link comes before the app shell.
