# 0043. Compare quotes for one home

- Status: accepted
- Date: 2026-12-16

## Context

A buyer often holds two or three quotes and the lowest total is the easy one to pick. The check answers one quote at a
time, so a cheap quote that is too small and a dearer one that fits were never seen next to each other. The feature was
planned on condition that everything before it was finished by 16 December 12:00 UTC; it was.

## Decision

- The home (appliances, city, nights, grid, fuel) exists once. The form keeps holding one quote, and a second record in the
  browser tab (`COMPARE_SLOT` in `src/check/storage.ts`) holds the lines of the others (`src/check/compare.ts`). Nothing is sent to the server.
- The comparison is a view after the three steps (`?step=compare`), and every quote in it is the same `runCheck` on the
  same home. There is no second engine and no score.
- The verdict decides which quote does best. Price only orders quotes that share a verdict, and when every quote falls
  short the page says none is ready to pay.
- "Made big enough" adds the engine's own fix (more of the same batteries and panels) at the quote's own prices. When the
  fix needs a part the quote does not price, such as a larger inverter, or a size is not stated, the page says it is not
  known. Labour and missing safety parts are left out, and the page says so.
- Bars are drawn in units of the home's need, with a full bar at `compare.barFull` times it, so the need line is at one
  place on every bar. The need differs between quotes on panels, because battery types lose different shares of what is
  stored; a shared scale in kWh would have put the line in a different place for each quote.
- The limit, the example pair and the bar scale are in `config/check.json` under `compare`. `max` below 2 hides the offer
  to add a quote.

## Consequences

- A made-up quote compared with another is checked at the first one's home, so its spoken result, which names its own
  home's numbers, is not offered there.
- A share link still carries one quote.

## Rollback

Set `compare.max` to 1 and `compare.samples` to an empty list in `config/check.json`, or revert the commit.
