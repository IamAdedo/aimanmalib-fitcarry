# 0028 Golden truth follows the prompt on single prices; a manifest ties documents to their sources

Status: accepted (2026-12-13)

Builds on ADR 0027 (golden quotes drawn from JSON, documents committed).

## Context

A review of the golden set found two faults.

1. The reader prompt (`prompts/extract.md`) says: when only one of unit price and line total is written, leave the other
   null and do not multiply. Four one-unit lines broke that rule in the truth. The handwritten note prints only
   "1 × 2.5kVA 24V inverter @ 350,000" and "1 × Workmanship @ 70,000", and the WhatsApp chat prints only "- 520k" and
   "Installation 150k". The truth still filled both price fields for those lines. A reader that followed the prompt would
   have lost a point on each, so the H2 score would have read low for the wrong reason.
2. The test "every truth number is printed on its document" drew the HTML again from the truth and searched that. It
   never read the committed files. Editing a truth (for example a.json's unit price 650000 → 651000 plus matching totals)
   without drawing the documents again still passed, so readers would be scored against a picture showing other numbers.

## Decision

- Those four lines now have `line_total: null` in the truth. The handwritten template prints "= total" whenever the truth
  has a line total, so the document and the truth follow one rule.
- On a one-unit line with a single written price, nothing on the line says whether that price is the unit price or the
  total. The scorer (`alignSinglePrice` in `eval/extract/score.ts`) accepts the price in either field. Filling both fields
  is still reported as a guess.
- The test now counts how often each number appears, so a price that the truth uses for both fields must be printed
  twice.
- `npm run eval:render` writes `eval/extract/docs/manifest.json`. For each case it stores a sha256 of the inputs (the
  source JSON, plus the base JSON for a photo, `layout.json`, `templates.ts`, `render.ts` and the page settings in
  `config/eval.json`) and a sha256 of the document written. A test hashes both again. A changed source with no new
  render, or a document edited by hand, fails the suite and names the case.

## Measured

- The same sabotage as in the review (a.json 650000 → 651000 with no new render) now fails the manifest test. So do one
  byte appended to `whatsapp.txt` and the old handwritten truth.
- After the new render the PNG, JPEG and text documents came out byte-identical, so drawing is deterministic. Only the
  two PDFs changed, because they carry a creation timestamp.

## Consequences

Any change to a source, the layout or the drawing code needs `npm run eval:render` and a commit of the documents plus the
manifest. A PDF render always changes the PDF bytes (timestamp), so the manifest changes with it.

## Rollback

Delete `eval/extract/manifest.ts`, the manifest file and its test, and stop `render.ts` from writing it. The truth fix
should stay because it matches the prompt.
