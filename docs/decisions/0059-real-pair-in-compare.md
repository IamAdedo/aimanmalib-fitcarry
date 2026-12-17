# 0059. A real pair from one installer in Compare

Status: accepted (2026-12-17)

## Context

Compare (ADR 0043) opened only with two made-up quotes, so the one place that shows a cheap quote that falls short next
to a dearer one that fits had no real example. One of the five real quotes, `installer-page-5kw-lifepo4`, comes from an
installer who sells a bigger package of the same kind on another public page (posted May 2025): the same 5 kW inverter
with a 10.24 kWh battery and 9 × 605 W panels, stated total ₦5,284,550. The page's own two subtotals add up to
₦5,284,250. Landing page, README and write-up all say "five real quotes", and that count must not change.

## Decision

- The pair lives in `data/real-pairs/thrillhouse-5kw.json`, not in `data/real-quotes/`. Its first quote names the
  existing real quote (`from`), whose home (appliances, city, nights, grid, fuel) both quotes are checked against; the
  second is typed in line by line from its page, with the stated total, an `assumed` list and its Malay lines. Only the
  link is kept: no names, phone numbers or pictures.
- `config/check.json compare.realPairs` lists the pairs. `/check?compare=<pair id>` opens one; a link "Two real packages
  from one installer" sits above the made-up pair's link. Each real quote's card links to its page.
- In the form a pair quote carries `realId` ("<pair id>:<position>"), dropped on the first edit like `sampleId`.
- The engine decides as for any quote: the smaller package is Don't pay yet (July panels 10.40 kWh against 15.55 kWh),
  the bigger one Check before you pay (battery passes; July panels 15.60 against 15.55 kWh pass, but the Panels card asks for the unstated controller solar input; no earthing line).
  `tests/real-pairs.test.ts` checks these answers, the page figures, the five-quote count, the absence of phone numbers
  and the README paragraphs.

## Consequences

- The pair is not one of the five: the five-quote table, the 37 golden cases and the reader eval are unchanged.
- A share link still carries one quote, so a shared real quote is shared without its source line.

## Rollback

Set `compare.realPairs` to an empty list in `config/check.json` (the link and the pair disappear), or revert the commit.
