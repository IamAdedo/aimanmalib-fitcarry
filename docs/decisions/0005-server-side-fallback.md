# 0005. Server-side fallback on refusal

- Status: accepted
- Date: 2026-12-10

## Context
A safety classifier can occasionally refuse a harmless document. The judging path must not dead-end.

## Decision
Every request sends the beta `server-side-fallback-2026-07-01` with `fallbacks: "default"` (both in `config/model.json`). When the
classifier refuses, the API reruns the same request on a fallback model in the same call. The app logs which model answered
(`usage.iterations` entries of type `fallback_message`). A final `stop_reason: "refusal"` means the whole chain refused: show a
friendly message and offer "Enter items yourself".

## Consequences
- Refusals are rare and never block the buyer.

## Rollback
If the endpoint rejects this combination with structured output, remove `fallbacks`, keep the refusal handling, and record the
change here.
