# 0042 Two reading pages: how the sums work, and who is behind the site

Status: accepted (2026-12-16)

## Context

The result page shows its working card by card, and the landing page tells the story, but no page laid out the method,
the sources and what is kept in one place, and none said who builds FitCarry. `/how-it-works` answered 404. A buyer about
to pay a deposit, or a judge, should be able to check a figure without opening the repository.

## Decision

- `/how-it-works`: the title beside a sky where each of the cities in `data/cities.json` is a sun at its real place,
  sized by its dullest month (NASA POWER). Then who does what (the model reads, the buyer confirms, the rules decide),
  made-up sample A worked out sum by sum, every check in words, the sources with links and the dated shop prices, what
  is kept and for how long, and the limits.
- `/about`: who builds it and where, who pays, the five public quotes with the engine's answer to each, what is still
  missing, and where to report a wrong number. The quotes carry the kind of poster and the month, with no link and no
  name: the page is about the sums, and an answer built on our defaults should not point at one installer.
- Nothing on either page is a typed figure. The worked example and the answers are the engine run at render, the sky and
  the prices are the data files, the days kept are `config/limits.json`. `config/story.json` picks the sample, the named
  cities, the lists and the links; the words are `method.*` and `about.*` in `messages/`.
- The pages use the sheet, buttons, badges and year chart of the check. The other languages show them in English, as the
  landing page does for text they do not carry (ADR 0035).
- A footer row links both pages from every page with a language switch, and "How it works" on the landing page links to
  the sums.

## Consequences

- `tests/story.test.ts` multiplies the shown factors and compares them with the engine's result, and holds the sky to the
  coordinates. `e2e/story.spec.ts` fails when a city name touches a sun or the edge of the picture, at 320, 390 and
  1440 px.
- The loader for the public quotes moved from the tests to `src/check/real-quotes.ts`, since a page now reads them.

## Rollback

Revert the commit, or `bash deploy/deploy.sh --rollback` on the host.
