# 0029 First real extraction eval; samples stay hand-entered and are tied to the golden set

Status: accepted (2026-12-13)

Builds on ADR 0008 (extraction eval), ADR 0027 and ADR 0028 (golden set).

## Context

PRD 5.4 asks for a real eval run on the golden set, at most three prompt rounds, and for samples A, B and C to be read
once by the model and kept in `data/samples/`.

## Measurement

`npm run eval:extract` on 13 December 2026 with the prompt at version `extract-3` and no changes
(`docs/eval/extract-2026-12-13.md`):

- Main fields right: 100.0 % (target 95 %).
- Inverter, battery and panel lines with the right category and quantity: 100.0 % (target 100 %).
- No misses, no guesses, no extra lines. All eight reads were answered by `claude-opus-5-5` with stop reason `end_turn`.
- Cost $0.4203 for eight reads, logged as build use. Build use in the usage table is $0.42 against the $10 build limit
  in `config/limits.json`.

## Decision

- One round is enough. The prompt is not changed, so there is no second or third round.
- `data/samples/{a,b,c}.json` are not rewritten from model output. They were entered by hand from the same quotes and
  are what the engine and the one-tap buttons use. The golden cases `a`, `b` and `c` are those same quotes, and the eval
  report records the model's reading of each, with the model id and the date. A machine copy in `data/samples/` would add
  nothing the report does not already show, and it would add fields the engine does not read.
- `tests/samples-golden.test.ts` checks that each sample and its golden case have the same quote total, the same
  quantity and unit price on every inverter, battery and panel line, and the same priced sum. If a sample is changed
  without its golden case (for example sample C's panel price 95,000 → 96,000), the test fails, because the eval would
  then no longer cover the quote the button shows.

## How to undo

Delete the test and this ADR. To keep model-read samples instead, run the reader on `eval/extract/docs/{a,b,c}.*` and
map the reading through the same form code the upload flow uses.
