# 0020 Quote reader on step 1: read, then the buyer checks every unsure line

Status: accepted (2026-12-12)

## Context

`POST /api/extract` (ADR 0018) could read a photo, PDF or pasted text, but nothing on the site called it: a buyer still
typed every line by hand. Judges asked for the photo path. The reader must never decide anything (ADR 0001), and the site
must keep working when the reader is off, out of allowance or without a key.

## Decision

- Step 1 of `/check` shows "Read my quote" above the samples: Take a photo (`capture="environment"`), Upload PDF or photo,
  Paste text. One request per quote; the file is sent once and not kept (the server caches only the reading).
- The reading becomes the normal editable form lines (`src/check/from-reading.ts`). Which reader category becomes which
  form line is `config/check.json` `readerCategories`. Each read line shows the words it came from.
- Lines the reader marked `confidence: low` say "Check this" and block the engine until the buyer fixes, removes or
  confirms them ("This line is right"). Editing a read line counts as checking it. The hold lives in the flow
  (`src/components/check/CheckFlow.tsx`), not only on the Next button: a URL asking for the home or result step
  (reload, back/forward, typed address) opens step 1 with the "still waiting" alert instead.
- Every failure maps to one plain message (`check.reader.error.*`) with an "Enter items yourself" button that moves focus
  to the hand-entry lines. Size limits in the messages come from `config/limits.json`.
- The panel is shown only when `config/limits.json` `aiEnabled` is true and a key is set (`src/ai/available.ts`). With AI
  switched off the step is the hand-entry form alone. `FITCARRY_READER=on` shows the panel without a key so browser tests
  can answer `/api/extract` with a frozen fixture (`tests/fixtures/reading-a.json`); no test calls a model.

## Rollback

Set `aiEnabled` to false in `config/limits.json` (the panel disappears, nothing else changes), or revert the commit
(`src/components/check/QuoteReader.tsx`, `src/check/from-reading.ts`, `src/check/reader-client.ts`, `src/ai/available.ts`,
`src/app/check/reader.css`, `check.reader.*` messages, `readerCategories`).
