---
title: Register a database
description: Add a PostgreSQL database to QueryLens, test the connection and understand the error messages.
---

Registering a database tells QueryLens to include it in every collection cycle. Set up a [monitoring role](/getting-started/monitored-databases/) on the server first.

## Steps

1. Open **Databases** and choose **Register Database**. You can also link straight to the open form with `/app/databases?register=1`.
2. Fill in the form:

   | Field | Rules |
   | --- | --- |
   | Display name | 1 to 100 characters. How the database is labelled in QueryLens; never sent to PostgreSQL. Duplicates are allowed. |
   | Host | Hostname or IP address, up to 255 characters. Letters, digits, `.`, `-`, `_`, `:`, `[` and `]`. |
   | Port | 1 to 65535. Defaults to 5432. |
   | Database | The PostgreSQL database to connect to, such as `postgres`, up to 63 characters. One server usually holds several; the table and index views only cover this one. |
   | Username | Up to 63 characters. |
   | Password | Up to 1024 characters. May be empty if the server does not ask for one. |

3. Select **Test Connection**. QueryLens opens a read-only session, runs `SHOW server_version` and reports either the server version or a short reason.
4. Select **Register**. The server tests the connection again, encrypts the password and saves the database. The list refreshes in place.

The new database appears as **Pending** until the next collection cycle visits it.

## What happens to the password

The password is encrypted with AES-256-GCM before it is written, using a key derived from `ENCRYPTION_KEY`. It is decrypted only by the collector, immediately before it connects. No endpoint returns it, no page renders it and no log contains it. The [security reference](/reference/security/#credential-protection) has the details.

## Connection errors

Both the test and the registration report failures as one of these reasons:

| Reason | What to check |
| --- | --- |
| Connection refused | The port, and that PostgreSQL listens on an address QueryLens can reach (`listen_addresses`). |
| Host not found | The hostname. Inside Docker, `localhost` means the container itself, not your machine. |
| Host unreachable | Firewalls and routing between the QueryLens host and the database. |
| Connection timed out | The same, or a server too busy to answer within 5 seconds. |
| Authentication failed | Username and password. |
| Access denied for this user | A `pg_hba.conf` entry for the QueryLens host and role. |
| Database does not exist | The database name. |
| Too many connections | `max_connections` on the server is exhausted. |
| Server is starting up or shutting down | Try again in a moment. |
| Insufficient privilege | The role needs `CONNECT` on the database. |
| SSL negotiation failed | The server requires TLS, which this version does not support. |
| Could not connect | Anything else. Check the server's own log. |

A database that fails the server side test is not saved. Invalid fields are highlighted with a message next to each one.

## Changing or removing a database

The interface has no edit or delete action. To remove a database, delete its row in the metadata database; its snapshots are deleted with it:

```sql
DELETE FROM databases WHERE name = 'Old reporting replica';
```

To change connection details, remove the database and register it again. Its old snapshots go with the old row.
