# 0025 Quote reader schema: at most 16 union-typed fields

Status: accepted (2026-12-13)

## Context

The first live reads on the site (13 Dec 2026, after the API key reached the server) all failed with HTTP 400. The API
refuses a structured-output schema with more than 16 nullable or union-typed fields, and `config/extract-schema.json`
had 19 (every unread value was `anyOf [x, null]`). The error was swallowed: the buyer saw "the reader is resting" and
the server logged nothing. The unit tests and e2e used a frozen fixture, so no test sent the schema to the API.

## Options tried on the live API (same made-up four-line quote, 13 Dec 2026)

- **Spec fields optional** (leave out what is not written, 9 unions): accepted, but the model returned one line out of
  four, no total, and made-up spec values (`kwh: 0`, a battery chemistry on an inverter). Rejected.
- **Spec fields stay nullable; `brand`, `model` and `currency` become plain strings, empty when not written** (16
  unions): all four lines, the printed total of ₦1,800,000 and the right spec values. Chosen.

## Decision

- `brand`, `model` and `currency` are `{"type": "string"}`; the prompt asks for an empty string when they are not
  written; `src/ai/reading.ts` turns an empty or blank string into `null`, so the rest of the app is unchanged.
- `tests/ai-input.test.ts` counts union-typed fields in the schema and fails above 16 (it fails on the old schema: 19).
- `promptVersion` is `extract-3`, so no reading cached under the old prompt is reused.
- `/api/extract` logs one line on a failed read: the reason and the API status, never the quote text.

## Consequences

- The schema is at the limit. A new nullable field needs another one turned into a plain value first; the test says so.
- Undo: revert the schema, prompt and `reading.ts` together; the test then fails until the schema fits again.
