# 0031 Real quotes: the live reader reads the same five posts

Status: accepted (2026-12-14)

## Context

ADR 0024 typed five public Nigerian quotes in by hand because the reader was not live yet, and said the same posts
would be read once it was. The reader has been live since 13 December.

## Decision

- Each of the five posts is pasted into the live reader (`POST /api/extract` on the production site) as text. The
  posts are text, so there is no photo to send. The pasted text stays out of the repo, as in ADR 0024.
- The reader's output is stored in `data/real-quotes/read/<id>.json` with `source_text` emptied, so no wording from
  the post is kept, plus model, token counts, cost and stop reason from the site's usage table.
- `tests/real-quotes-reader.test.ts` checks the stored reading against the typed file (same total, same priced line
  totals) and runs the engine on the reader's lines as they come, through the same mapping the form uses
  (`linesFromReading`). The answer must match the typed answer. The test also ties the README column and
  `docs/eval/reader-real-quotes-<date>.md` to the readings.
- Five reads cost $0.28; `config/limits.json` was not changed.

## Undo

Delete `data/real-quotes/read/`, the test, the report, and the "Quote reader" column and its sentence in both READMEs.
