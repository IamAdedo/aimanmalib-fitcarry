# 0011. Hosting

- Status: accepted
- Date: 2026-12-10

## Context
FitCarry needs a public URL for judges, native modules (`sharp`, `better-sqlite3`) and a small, predictable footprint on a shared
server.

## Decision
- Docker image on `node:22-bookworm-slim` (glibc, so native modules install without musl issues), Next.js `output: standalone`.
- Container limits: 1 CPU, 768 MB memory, labelled with the event entry.
- `deploy/deploy.sh` builds and tags `fitcarry:<sha>`, records `CURRENT_TAG` and `PREVIOUS_TAG`, starts the container, checks
  `/api/health` and the public page, and rolls back by itself on failure. Manual rollback: `bash deploy/deploy.sh --rollback`.
- Traefik routes one host name through a single dynamic config file, with the `compress` middleware.
- DNS is not proxied by Cloudflare, so the real client IP reaches Traefik (`X-Real-Ip`) for rate limiting, and there is no injected
  beacon or 4-hour edge cache on scripts.

## Consequences
- A deploy is one command with a tested rollback.

## Rollback
`bash deploy/deploy.sh --rollback` restarts the previous image tag.
