# 0002. SQLite, not Postgres

- Status: accepted
- Date: 2026-12-10

## Context
There are no accounts and no tenants. The only stored data is anonymous: share links (30 days), a cache of AI readings
(30 days), and rate-limit counters.

## Decision
Use `better-sqlite3` with one file at `state/fitcarry.db`. In the container `state/` is a bind mount, never `/tmp`.
Retention periods live in `config/limits.json`.

## Consequences
- One process, no database server, trivial backups (copy one file).
- Not suitable for multiple app instances writing at once; FitCarry runs one container.

## Rollback
If accounts or institutions are added, move to Postgres with access rules on each row. Each table is small and self-contained, so the
move is one table at a time.
