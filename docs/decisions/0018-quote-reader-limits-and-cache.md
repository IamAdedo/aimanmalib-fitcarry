# 0018. Quote reader: input checks, cache and spend accounting

- Status: accepted
- Date: 2026-12-12

## Context
The product spec fixes the reader's model, schema, file limits, caps and cache period. It leaves open how the caps
count, how a fallback answer is priced, how big a photo may be, and what checks a PDF.

## Decision
- Photos are re-encoded to JPEG with the long edge capped at the model's own image limit (2576 px,
  `config/limits.json` `upload.maxImagePx`), so dense quote text keeps its detail and the model does not downscale again.
  Re-encoding also drops photo metadata (location, device).
- The real type comes from the first bytes; PDF pages are counted with `pdf-lib`. A file that claims to be a PDF but
  cannot be parsed is refused.
- The per-visitor count goes up only when the model is called. A cached reading (same bytes, prompt, schema and model)
  is free and does not count.
- The visitor IP is hashed with a random salt that changes every UTC day and is kept for that day only. Requests without
  an `X-Real-Ip` header share one allowance.
- Each response is priced per attempt from `usage.iterations`: a refused attempt at the requested model's price and the
  fallback attempt at its own model's price. A model missing from the price table is priced at the `unlisted` row (the
  most expensive tier) so the caps can only be reached early, never late.
- Build and eval runs count toward the total cap and their own build cap, not toward the visitors' daily cap.
- A refused, cut-off or malformed answer is still logged with its cost and stop reason, and is never cached.

## Consequences
- Two requests that arrive at the same moment can each pass the cap check, so a cap can be exceeded by at most one call
  per request in flight (a few cents).
- Without `ANTHROPIC_API_KEY` the reader answers "unavailable" and the rest of the site works as before.

## Rollback
Each rule is one function in `src/ai/limits.ts` or `src/ai/input.ts`; the numbers are in `config/limits.json` and
`config/model.json`.
