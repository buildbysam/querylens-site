---
title: Data model
description: The four tables in the metadata database, their columns and their relationships.
---

QueryLens stores everything in four tables in its metadata database. The schema is defined in `src/shared/db/schema.ts` and created by the migrations in `drizzle/`.

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    DATABASES ||--o{ SNAPSHOTS : produces
    USERS {
        uuid id PK
        varchar name
        varchar email UK
        text password_hash
        timestamp created_at
        timestamp updated_at
    }
    SESSIONS {
        uuid id PK
        uuid user_id FK
        text refresh_token_hash
        timestamp expires_at
        timestamp created_at
    }
    DATABASES {
        uuid id PK
        varchar name
        varchar host
        integer port
        varchar database_name
        varchar username
        text protected_password
        timestamptz created_at
    }
    SNAPSHOTS {
        uuid id PK
        uuid database_id FK
        varchar view_name
        timestamptz captured_at
        json payload
        integer row_count
    }
```

## `users`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid`, primary key | `gen_random_uuid()` |
| `name` | `varchar(100)` | Shown as initials in the top bar. |
| `email` | `varchar(255)`, unique | The sign in identifier. |
| `password_hash` | `text` | bcrypt hash at cost 15. The password itself is never stored. |
| `created_at`, `updated_at` | `timestamp(3)` | |

## `sessions`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid`, primary key | Carried in both JWTs as `sessionId`. |
| `user_id` | `uuid`, references `users.id` | `ON DELETE CASCADE` |
| `refresh_token_hash` | `text` | SHA-256 of the current refresh token, replaced on every rotation. |
| `expires_at` | `timestamp` | Seven days ahead, pushed forward on every rotation. |
| `created_at` | `timestamp` | |

## `databases`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid`, primary key | |
| `name` | `varchar(100)` | Display name. Duplicates are allowed. |
| `host` | `varchar(255)` | Hostname or IP address. |
| `port` | `integer` | Default `5432`. |
| `database_name` | `varchar(63)` | |
| `username` | `varchar(63)` | |
| `protected_password` | `text` | AES-256-GCM ciphertext in the form `v1.<iv>.<tag>.<ciphertext>`. No read path selects it. |
| `created_at` | `timestamptz` | |

## `snapshots`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid`, primary key | |
| `database_id` | `uuid`, references `databases.id` | `ON DELETE CASCADE` |
| `view_name` | `varchar(63)` | One of the [collected views](/reference/collected-views/). |
| `captured_at` | `timestamptz` | The same for every view collected in one visit to a database. |
| `payload` | `json` | Array of row objects exactly as the view returned them. |
| `row_count` | `integer` | Number of rows in `payload`. |

The index `snapshots_database_view_captured_idx` on `(database_id, view_name, captured_at DESC)` serves the "latest snapshot of each view" queries.

Why `payload` is `json` rather than `jsonb`, and how values are typed, is explained in [snapshot storage](/concepts/snapshot-storage/).

## Migrations

| Migration | Creates |
| --- | --- |
| `20261103135916_create users and sessions tables` | `users`, `sessions` |
| `20261117091822_create databases and snapshots tables` | `databases`, `snapshots`, the snapshot index |

See [database migrations](/guides/database-migrations/) for changing the schema.
