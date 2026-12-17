# 0054. "One night" and the sun strip: the ledger's figures drawn

Status: accepted (2026-12-17)

## Context

"Why it matters" and "Data we use" told their figures in sentences. The generator line gave a cost per hour, but not
what a battery that runs flat before morning costs a family, which is the point of the check. "Data we use" was a plain
list. Both parts needed a drawing made from the same numbers the check uses, not an illustration.

## Decision

- **One night** is a ledger row after the generator line. Its value is the petrol for a whole night on the generator
  alone: the check's default night (`config/rules.json` `inputs.nightHoursDefault`) times the generator line's hourly
  cost (`config/landing.json` `facts.generatorKva` at half load, the dated petrol price). Under it, one bar per line on a
  shared dusk-to-dawn scale with hour marks: the generator alone, then each sample named in `config/landing.json`
  `night.samples` (A and B). A sample's battery hours are the `hours` value of the engine's own night-battery check for
  that sample, capped at its night; the rest of the night is generator hours, priced the same way. Battery hours are
  sun, generator hours are the sheet's ink. A half sun sets at dusk and rises at dawn under the bars. The cost
  assumptions are written under the bars; naira are rounded to the nearest hundred.
- **Sun strip** heads "Data we use": one sun per city the check has sunshine for, placed by the mean of its twelve
  NASA POWER months, from the dimmest to the brightest. Suns that would overlap stack upwards. The configured city
  (`facts.city`) is outlined, like the result page's marked month, and the two ends carry their names and values.
- Both are inline SVG with a text alternative (`role="img"` and `aria-label` per bar, the strip's caption and ends).
  Nothing moves. Copy is in `messages/en.json` and `messages/ms.json` (`landing.why.night.*`, `landing.data.strip*`); the
  beta languages fall back to English like the rest of the ledger. Styles live in `src/app/landing-night.css`.
- `tests/landing-night.test.ts` works every figure out again from the engine and the data files and renders both
  drawings in English and Malay.

## Undo

Remove `night` from the rows in `WhyItMatters` and `SunStrip` from `DataWeUse`, or drop a sample id from
`night.samples` to drop its bar.
