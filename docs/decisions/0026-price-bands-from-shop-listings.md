# 0026 Price bands from dated shop listings

Status: accepted (2026-12-13)

## Context

The price check (spec section 5.2) compares a quote's ₦ per panel watt, ₦ per usable battery kWh and ₦ per inverter kVA
with a range, but only when at least three dated public sources back that range (ADR 0016; until now no listings were
stored, so the card stayed hidden). Section 5.3 asks for up to three public listings per category from Nigerian solar
shops, read once with an ordinary browser, robots.txt respected, no crawler.

## Decision

- `data/harga/{panel,battery,inverter}.json` hold three listings each from shop product pages read by hand on
  2026-12-13: price, the spec needed for the unit (W; V, Ah and chemistry; kVA), the page URL, the date and the line as
  read. robots.txt allowed each page (or the shop had none); shops whose robots.txt did not clearly allow the page, or whose page did not load, were left out.
- The bands are like for like: 550 W panels, 5 kWh LiFePO4 batteries, 5 kVA 48 V hybrid inverters, the sizes home
  quotes use most. A battery listing becomes ₦ per usable kWh with the same depth of discharge the engine uses.
- `src/check/price-bands.ts` turns each listing into the engine's unit and the band runs from the cheapest to the dearest
  listing, widened by `config/rules.json` `priceCheck.bandMargin` (0.25) each way, because a quote also carries
  delivery and the installer's margin. `sources` counts distinct pages, so the rule of three is enforced by the engine.
- The catalog carries the bands and `toEngineInput` passes them, so the form, the shared page and Ask all see them.
  "How we checked" names the shops and the month they were read.
- Made-up sample B ("Looks right") listed its 5 kVA inverter at ₦1,100,000, ₦220,000 a kVA, which is above every
  listing even with the margin; it now lists ₦780,000 (total ₦4,440,000) so the sample stays an honest "Looks right".

## Measured

Sample A, sample C and the five typed real quotes keep their verdicts (`tests/samples.test.ts`,
`tests/real-quotes.test.ts`); one real quote's panels sit below the band, which asks a question and does not change
its verdict.

## Undo

Delete `data/harga/` (the card hides itself again) or set `bandMargin` wider; prices go stale, so refresh the files
with a new `retrieved` date rather than editing old ones.
