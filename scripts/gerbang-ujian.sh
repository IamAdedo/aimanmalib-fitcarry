#!/usr/bin/env bash
# Full test gate: lint, typecheck, unit tests, production build, browser tests.
# Runs on CI (Depot). Browser tests install their own browsers only when CI=1.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== lint";      npm run -s lint
echo "== typecheck"; npm run -s typecheck
echo "== unit";      npx vitest run --reporter=dot
echo "== build";     npm run -s build

if [ "${CI:-}" = "1" ] || [ "${GATE_E2E:-}" = "1" ]; then
  if [ "${CI:-}" = "1" ]; then
    npx playwright install --with-deps chromium webkit >/dev/null
  fi
  echo "== e2e";     npx playwright test --reporter=dot
else
  echo "== e2e skipped (set GATE_E2E=1 to run locally)"
fi
echo "gate OK"
