# 0024 Real quotes: five public quotes typed in by hand, before the reader is live

Status: accepted (2026-12-13)

## Context

The round-one judge notes ask for proof on real quotes, not only on made-up samples. The plan was to run five quotes
posted in public in Nigeria through the photo reader, then the engine. The reader needs an API key that is not on the
server yet, and the evidence is worth having now.

## Decision

- Five public quotes (four Nairaland posts, one installer's package page) are typed in by hand, line by line as each
  post gives them, into `data/real-quotes/<id>.json`, the same shape as the made-up samples plus `source`, `seen`,
  `quote` and `assumed`.
- Only the link is kept. No names, phone numbers or pictures; a test fails on anything that looks like a phone number,
  an e-mail address or an image file name.
- Inputs a post leaves out are filled the way the form would fill them: Lagos, "some grid", the tile default hours, a
  preset list when the post names no appliances. Every such input is listed in the file's `assumed`.
- The quotes go through the form's own path (`toEngineInput`), so a battery sold only by kWh stays unknown, as it would
  for a buyer. The report names this as a gap in the form.
- `tests/real-quotes.test.ts` reruns the engine and checks every answer and number in `README.md`, `README.ms.md` and
  `docs/eval/real-quotes-<date>.md`.

## Later

When the reader is live, the same five posts are read by it and the report gains a column for what it missed.
Undo: delete `data/real-quotes/`, the test, the report and the two README sections.
