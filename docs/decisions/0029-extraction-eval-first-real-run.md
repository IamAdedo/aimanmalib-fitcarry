# 0029 First real extraction eval, and the model's stored reading of samples A, B and C

Status: accepted (2026-12-13)

Builds on ADR 0008 (extraction eval; samples are real stored readings), ADR 0027 and ADR 0028 (golden set).

## Context

PRD 5.4 asks for a real eval run on the golden set, at most three prompt rounds, and for samples A, B and C to be read
once by the model and kept in `data/samples/` with the model id and the date.

## Measurement

`npm run eval:extract` on 13 December 2026 with the prompt at version `extract-3` and no changes
(`docs/eval/extract-2026-12-13.md`):

- Main fields right: 100.0 % (target 95 %).
- Inverter, battery and panel lines with the right category and quantity: 100.0 % (target 100 %).
- No misses, no guesses, no extra lines. All eight reads were answered by `claude-opus-5-5` with stop reason `end_turn`.
- Cost $0.4203 for eight reads, logged as build use.

`npm run eval:samples` the same day read the documents behind samples A, B and C once more, with the cache dropped for
those three documents so the record names the model that answered:

- A $0.0468, B $0.0652, C $0.0499, all `claude-opus-5-5`, `end_turn`, prompt `extract-3`.
- Each reading has the sample's quote total and the same quantity and unit price on every inverter, battery and panel
  line. The other lines differ only in category names: the reader uses the detailed protection and labour categories,
  the form folds them into its own protection line (`config/check.json` `readerCategories`).
- Build use in the usage table after both runs: $0.5823 over 11 reads, against the $10 build limit in
  `config/limits.json`.

## Decision

- One round is enough. The prompt is not changed, so there is no second or third round.
- The model's reading of each sample is kept as read in `data/samples/read-{a,b,c}.json` (path in `config/eval.json`
  `sampleReadingFile`), with the document path, the document hash from the eval manifest, the model asked, the model
  that served, the prompt version, the date, the stop reason and the cost. This is the stored real reading ADR 0008 asks
  for.
- The one-tap files `data/samples/{a,b,c}.json` stay in the form's own shape (city, loads, fuel and the expected
  verdict, which no quote holds), so the buttons and the engine keep reading them unchanged.
- `tests/samples-golden.test.ts` ties the three together: each sample matches its golden case (quote total, every
  inverter, battery and panel line, priced sum), and each stored reading matches its sample (quote total and the same
  lines), names a Claude model with stop reason `end_turn`, and was taken from the document whose hash is in the eval
  manifest today. Changing a sample, its golden case, its document or its reading without the others makes the test fail.
- `tests/read-samples.test.ts` runs the script with a fake client and checks that a second run reads again instead of
  returning the cached reading.

## How to undo

Delete `eval/extract/read-samples.ts`, `data/samples/read-*.json`, the `eval:samples` script and the second block of
`tests/samples-golden.test.ts`. To read the samples again after a prompt or document change, run `npm run eval:samples`
with the key in the environment; the test then checks the new readings.
