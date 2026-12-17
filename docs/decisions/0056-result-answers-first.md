# 0056. The result answers first: verdict, reason, what to change, what to ask; the rest folded

Status: accepted (2026-12-17)

## Context

The result page showed the verdict, then all eight check cards in a fixed order next to the year chart, the fix and the
installer questions. On a phone that meant a reader had to scroll past every card, passed ones included, and the whole
chart before reaching what to change and what to ask the installer. The answer was there, but not in the order a family
reading on a phone needs it.

## Decision

- **Order.** The verdict band with its main reason (unchanged), then "To make this quote work", then "Questions to ask
  your installer", then "What needs a look": only the cards that fail or need checking, worst first. Among cards of the
  same status the page order stays, so the card behind the verdict's reason always opens the list (`splitCards` in
  `src/check/present.ts`). On wide screens the fix and questions stand in the left column and the cards in the right.
- **Folded rows.** The cards with nothing to fix (passed, or for information only) and the year chart sit in two native
  `details` rows under them (`Fold` in `src/components/check/ResultParts.tsx`). A closed row still says what is inside:
  the names of the folded checks, or the dullest month. Each row is a hairline with a 44 px round chevron; no card holds
  another card.
- **Nothing is lost.** Every card and its "How we checked" stay in the page and are reached with Tab and Enter; the
  engine and its 11 checks are unchanged. Printing opens the folded rows (`beforeprint`) and closes them after.
  The share page `/s/[id]` renders the same view, so it reads the same way.
- The `year` crop of "What you get" opens its row first (`config/landing.json` `open`).

Measured on a local build, sample A, B and C (page height in CSS px, before -> after): iPhone 13 5472 -> 4575,
4158 -> 2426, 4782 -> 3486; Chromium 1440 3268 -> 2878, 2875 -> 2014, 2983 -> 2308. The verdict and its reason end at
380, none and 488 px on the iPhone 13 (screen 664 px), as before.

`tests/result-first.test.ts` checks the split for every sample (nothing lost, worst first, the verdict's card first) and
that the cards still cover all 11 checks. `e2e/result-first.spec.ts` checks the order and the first screen on an
iPhone 13, every card reached by keyboard, print, the share page and 320 px.

## Undo

Revert this change: `ResultView` goes back to one list of cards beside the chart, fix and questions.
