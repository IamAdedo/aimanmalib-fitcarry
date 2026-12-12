# 0003. Model: claude-opus-5-5 with explicit effort

- Status: accepted
- Date: 2026-12-10

## Context
Quotes arrive as blurry phone photos, handwriting, scanned PDFs and pasted chat messages. Vision quality matters more than
cost per call, and total spend is capped (`config/limits.json`).

## Decision
- Model `claude-opus-5-5`, set in `config/model.json`.
- Quote reading uses `effort: "medium"`; Ask FitCarry uses `effort: "low"`. Both are set explicitly in config.
- Requests send `thinking: {type: "adaptive"}`. They never send a disabled thinking block or a fixed thinking budget; this model
  rejects both.
- Token prices are stored in `config/model.json` and must be checked against the official Anthropic pricing page before AI calls
  ship. The check (URL and date) is appended to this record.

## Consequences
- Cost per reading is logged from the `usage` block of each response multiplied by the configured prices.

## Rollback
Changing the model is one value in `config/model.json` followed by a rerun of the extraction eval. Another model is adopted only if
it keeps the measured extraction accuracy target.

## Price check (2026-12-12)
Checked against https://platform.claude.com/docs/en/about-claude/pricing on 2026-12-12: Claude Opus 5.5 costs $4 per million
input tokens, $5 per million for 5-minute cache writes, $0.20 per million for cache reads and $20 per million output tokens.
These rows, plus the likely fallback models and an `unlisted` row priced at the most expensive tier, are in
`config/model.json`.
