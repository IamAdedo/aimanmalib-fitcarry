# 0004. Structured output for reading, not forced tool calls

- Status: accepted
- Date: 2026-12-10

## Context
Quote reading must return JSON in a fixed shape. Forcing a specific tool (`tool_choice` `any` or `tool`) is rejected by the chosen
model.

## Decision
- Reading uses `output_config.format` with the JSON schema in `config/extract-schema.json`, then validates again with zod.
- Ask FitCarry uses `tool_choice: auto` with tools marked `strict: true`.
- No assistant prefill.
- Code always checks `stop_reason` (`refusal`, `max_tokens`) before reading content.

## Consequences
- Invalid or truncated output becomes a friendly error with the manual entry path, never a crash.

## Rollback
If structured output proves unreliable for a document type, fall back to a single strict tool with `tool_choice: auto` and the
same zod validation.
