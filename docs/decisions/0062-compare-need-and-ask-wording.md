# 0062. Compare says why the panels' need differs; Ask writes numbers grouped and says FitCarry

Status: accepted (2026-12-17)

Builds on ADR 0043 (Compare quotes) and the Ask FitCarry number guard (PRD 5.5).

## Context

Comparing the two made-up quotes for one house, the panels check reads "needs 10.7 kWh" under quote 1 and "needs 9.7 kWh"
under quote 2, with nothing to say why the same home needs different amounts. The reason is in the engine: the night's use
goes into the battery first, and `needKwh` divides it by the battery's round trip (`config/rules.json`
`battery.roundTripEfficiency`: 0.8 for lead-acid types, 0.95 for lithium). Ask FitCarry answers, recorded on the live site,
said "The engine still says…" and "Di engine say…" and wrote figures copied from tool results as "4000 W" next to
"₦1,080,000".

## Decision

- The engine result carries the round trip it used: `energy.roundTrip`. `needWhy()` in `src/check/compare.ts` returns one
  share per quote, as a whole percentage, only when the needs differ as shown (one decimal) and the batteries' shares
  differ. Compare shows it as one line under the panels check (`compare.needWhy`, `compare.giveBack` in English and Malay;
  the beta languages fall back to English).
- `src/ai/answer-polish.ts` runs on the answer the buyer sees, after the number guard, so the guard still reads the model's
  own figures: whole numbers of 1,000 or more get the page language's separators (a bare four-digit year is left alone),
  and the words listed per language in `config/limits.json` `ask.polish.names` ("the engine", "di engine", "enjin") become
  "FitCarry". The prompt asks for the same, so most answers need no change.

## Consequences

- The guard already reads grouped numbers ("₦9,876,543" is still caught); `tests/compare-ask-words.test.ts` checks that
  every frozen live answer stays grounded after polishing and no longer says "the engine".
- Rollback: drop the `polishAnswer` call in `src/ai/ask.ts` and the line in `CompareView.tsx`; `energy.roundTrip` can stay.
