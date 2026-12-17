# 0061. A shorter home page on phones, and app icons

Status: accepted (2026-12-17)

Builds on ADR 0055 (the sun's path over the sheet), ADR 0056 (folded rows) and ADR 0057 (the anchor row).

## Context

On an iPhone 13 (WebKit) the English home page was 17,960 px tall (measured on the live site, 17 Dec): too long to
scroll to the end on a phone. Folding the three reference parts at the foot (Data we use, Questions, Honest limits) saves
about 1,700 px: measured, not enough. Most of the height was three parts that stack large pictures one under another on a phone: How it works
(2,732 px), What you get (2,738 px) and Why it matters (2,647 px). The site also answered 404 for `/favicon.ico`,
`/apple-touch-icon.png` and `/manifest.webmanifest`.

## Decision

- **Folds.** Data we use, Questions and Honest limits start folded in a native `details` (`src/components/landing/Fold.tsx`).
  The heading is the disclosure's label, so it stays in view, in the heading outline and in the Tab order; the plus turns
  into a cross when open. The header's anchors and a `/#part` link open the part they point at, and printing opens every
  fold (`FoldOpener.tsx`).
- **Rails, phones only (below 48 rem).** How it works (three steps), What you get (three pieces and the two told in words),
  Why it matters and the Pidgin part sit side by side in a sideways scroll-snap row, the next one showing at the edge.
  Each rail is focusable, so the keyboard can scroll it. Wide screens keep their layout.
- **Why it matters in leaves** (`config/landing.json` `whyLeaves`): the four short figures are one leaf, the night drawing
  one and the year of sun one, so no leaf stands half empty beside the tall night drawing. Stacked, the leaves read as the
  same ledger as before.
- **Transcripts on the landing page** sit behind "Read the words" under each Listen player. The result page keeps them open.
- **Tighter sheet on phones:** 40 px between parts instead of 65, a lower sun's arc.
- **The five real quotes stay open**, one under another: they are the evidence.
- The budget is `config/landing.json` `phoneHeight.max` (11,000 px); `e2e/fold.spec.ts` measures it on WebKit iPhone 13 with
  every fold shut (10,843 px locally, 17 Dec; with the three folds forced open it is 12,357 px and the test fails).
- **Icons:** `scripts/app-icons.ts` (`npm run icons`) draws `src/app/apple-icon.png` (180 px, square: iOS rounds it),
  the same file at `public/apple-touch-icon.png`, `src/app/favicon.ico` (16, 32, 48 px) and `public/icons/icon-192.png` and
  `-512.png` from the mark in `src/app/icon.svg`. `src/app/manifest.ts` takes its name and description from
  `messages/en.json`, colours from `config/brand.json`, start and display mode and sizes from `config/site.json` `app`.
  `tests/app-icons.test.ts` checks the files' sizes and the manifest.
- The README and landing pictures (`scripts/readme-shots.ts`) are of the check and result pages, which this does not change,
  so they are not taken again.

## Consequences

- On a phone, the steps, pieces and figures past the first are one swipe away instead of one scroll away.
- A part added to the page later should fit the budget; the e2e test says by how much it does not.

## Rollback

Revert the commit: the sections return to their stacked, open form and the icons to 404.
