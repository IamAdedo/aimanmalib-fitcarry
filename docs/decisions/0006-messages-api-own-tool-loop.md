# 0006. Messages API with our own tool loop, not managed agents

- Status: accepted
- Date: 2026-12-10

## Context
Ask FitCarry's tools are engine functions in the same process. Answers need a number guard, hard limits and at most three tool
calls. No sandboxed work is involved.

## Decision
Use the Messages API directly with a small tool loop in `src/ai/ask.ts`. Tool call count comes from `config/model.json`.

## Consequences
- Low latency, no session cost, every tool result is checked in-process.

## Rollback
If Ask grows multi-step work that needs a sandbox, revisit a managed agent runtime in a new record.
