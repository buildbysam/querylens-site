---
title: Manage users
description: Create accounts with the create-admin script, and remove them or sign them out from the database.
---

QueryLens has no sign up page and no user management screen. Accounts are created by an operator with `scripts/create-admin.js`, a plain Node.js script that needs no build.

## Create an account

From a source checkout:

```bash
pnpm create-admin --name "Ada Lovelace" --email ada@example.com
```

With Docker Compose, run it in a one-off container from the `migrate` image, which is the image that contains the setup scripts:

```bash
docker compose run --rm migrate node scripts/create-admin.js --name "Ada Lovelace" --email ada@example.com
```

The script prompts for the password twice without echoing it. For automation, set `ADMIN_PASSWORD` instead and the prompt is skipped:

```bash
ADMIN_PASSWORD='S3cure!pass' pnpm create-admin --name "Build Bot" --email bot@example.com
```

Avoid leaving the password in your shell history; read it from a secret store where you can.

### Rules

| Input | Rule |
| --- | --- |
| `--name` | Required, 1 to 100 characters. Shown as initials in the top bar. |
| `--email` | Required, a valid email address, unique across accounts. |
| Password | 8 to 20 characters with at least one upper case letter, one lower case letter, one digit and one special character. |

The script finds `DATABASE_URL` the same way the app does: the environment first, then `.env.<NODE_ENV>.local`, `.env.local` and `.env`. It refuses to create a second account with the same email.

## Every account is equal

There are no roles. Every account can register databases, read every snapshot and resume the scheduler. Only create accounts for people who should have that access.

## Sign someone out everywhere

Sessions are rows in the `sessions` table. Deleting them ends every session of that user on the next request, even if an access token has time left, because each request checks that its session still exists:

```sql
DELETE FROM sessions
WHERE user_id = (SELECT id FROM users WHERE email = 'ada@example.com');
```

## Remove an account

Delete the user row. Their sessions are deleted with it through `ON DELETE CASCADE`:

```sql
DELETE FROM users WHERE email = 'ada@example.com';
```

## Change a password

There is no password change command. Remove the account and create it again with the new password.

## Sign everyone out

Changing `COOKIES_SECRET`, `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` and restarting invalidates every existing cookie, so all users have to sign in again.
