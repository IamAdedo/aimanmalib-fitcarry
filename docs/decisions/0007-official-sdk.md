# 0007. Official SDK and key handling

- Status: accepted
- Date: 2026-12-10

## Context
Guessing API method names wastes time and causes subtle bugs.

## Decision
- Use the official `@anthropic-ai/sdk`. Method names come from the official documentation, not memory.
- The key is `ANTHROPIC_API_KEY` in the container environment only. It is never committed, logged, or baked into an image
  (`.env*` is in `.gitignore` and `.dockerignore`).
- Streaming with `finalMessage()`, `max_tokens` 16000, 90 s timeout, one retry for 429 and 5xx only (values in
  `config/model.json`).

## Consequences
- Rotating the key is an environment change and a container restart.

## Rollback
None needed; the SDK is a thin client over the HTTP API.
