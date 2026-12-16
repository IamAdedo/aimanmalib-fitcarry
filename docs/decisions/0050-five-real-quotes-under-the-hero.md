# 0050. "We checked five real quotes" sits first on the landing sheet

Status: accepted (2026-12-17)

Builds on ADR 0019 (landing story), ADR 0042 (`/about` lists the public quotes) and ADR 0043 (comparison slips).

## Context

The five public quotes typed in from Nigeria (`data/real-quotes/`) were the strongest evidence that the checks matter,
but they lived only in the README table and on `/about`. A visitor to the home page saw made-up samples only, and a
judge read "no real quotes on the site". The README table and the `/about` list are worked out from the same files.

## Decision

- A new section, "We checked {count} real quotes", is the first part of the paper sheet, directly under the hero and
  before "Why it matters". The quotes are evidence of the problem, so "problem before product" (ADR 0019) still holds:
  the real quotes and "Why it matters" both come before "How it works".
- One slip per file in `data/real-quotes/`, built when the page renders (`src/landing/quotes.ts`, reusing the `/about`
  rows): the answer as the slip's coloured head (as on the comparison slips), the quote total, the parts, the engine's
  main reason, the other checks that are not a pass, the site, kind of poster and month, and a disclosure listing what
  the post left out and what the site's defaults put in. Above the slips, a tally of the answers, worst first
  ("4 of 5 Don't pay yet"). Nothing on a slip is typed; the words are `landing.quotes.*` in `messages/`.
- Each slip links to its post, as the README table already does. `/about` keeps ADR 0042's rule (no link, no name):
  that page is about the sums. On the landing slip the link sits beside the list of filled-in defaults and the note
  "read each answer as a first check", so the answer is not presented as a judgement on one installer.
- What the post left out is listed in the visitor's language: each data file carries `assumedIn.ms`, line for line
  with `assumed`. A language without its own list (Pidgin, Hausa, Yorùbá, Igbo) shows the English list, marked
  `lang="en"`. No Pidgin copy was added for the section; it falls back to English like the rest of the beta subset.
- Styles live in `src/app/landing-quotes.css` (class prefix `realq`); the route-stylesheet test now covers every
  `landing-*.css`. On a phone the slips stack with the head on top; from 60 rem the head is a column on the left so the
  five answers line up down the page.
- `tests/landing-quotes.test.ts` binds each slip to both README rows (answer, total, and a main reason the engine flags
  for that quote) and fails when a data file changes without the README following. `e2e/home.spec.ts` checks the
  slips, their links and disclosures, and no sideways scroll at 320 px with every disclosure open.

## Way back

Remove `<RealQuotes …/>` from `src/app/page.tsx` (or revert this commit). The `assumedIn` lists in the data files are
read nowhere else and can stay.
