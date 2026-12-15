# 0037 Public CI on GitHub Actions, without secrets, running once the repository is public

Status: accepted (2026-12-14)

Builds on the Depot gate (`.depot/workflows/gerbang.yml`, `scripts/gerbang-ujian.sh`).

## Context

The full gate (lint, types, unit tests, build, browser tests) runs on Depot, which a judge cannot see. A judge
reading the public repository looks for a CI badge and a run they can open. The repository stays private until the
house opens it at submission time.

## Decision

- `.github/workflows/ci.yml` runs on push, pull request and by hand: `npm ci`, then the gate's own commands
  `npm run -s lint`, `npm run -s typecheck` and `npx vitest run --reporter=dot` (engine, golden cases, config, every
  language file, the submission texts). Node comes from `.nvmrc`.
- No secrets, read-only token (`permissions: contents: read`), no browser tests and no build: those stay on Depot.
- The job carries `if: !github.event.repository.private`, so pushes while the repository is private record a skipped
  run and spend no Actions minutes. The first real run is the first push or manual run after the repository is public.
- `tests/ci-workflow.test.ts` fails when the workflow drifts from the gate's commands or `.nvmrc`, asks for a secret
  or starts running browser tests.
- `CHANGELOG.md` (Keep a Changelog) starts at 0.1.0, dated on the last code day.
- The README "Tests" section carries the badge; it shows a status once the repository is public.

## Way back

Delete `.github/workflows/ci.yml`, `tests/ci-workflow.test.ts` and the badge line in both READMEs. The Depot gate is
unchanged either way.
