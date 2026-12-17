# 0055. One system for the sheet: the sun's path, the tear line and the name at the foot

Status: accepted (2026-12-17)

## Context

The landing sheet already had its pieces: night and sun in the hero and the last call, paper slips for the real quotes,
real screenshots in phone frames for "How it works" (steps 2 and 3 included, ADR 0047). But between the parts of the
sheet there was only a plain grey rule, so the middle of the page read as separate blocks rather than one sheet, and the
page ended on a small footer. Two more faults: from about 960 to 1150 px the two-column hero's phone column is narrower
than the sun, so the sun showed under the horizon at both sides of the night panel; at 1024 px it was also cut by the
window's edge.

## Decision

- **The sun's path.** Each part named in `config/landing.json` `sunpath.chapters` opens on a perforated tear line, like a
  page torn from a quote pad, with the day's arc drawn dashed above it. The sun stands on that arc a little further along
  in each part: the parts are spaced evenly between sunrise and sunset (`src/landing/sunpath.ts`), so it climbs over the
  first parts, crosses the top over the middle one and goes down over the last, before the last call shows it on the
  horizon. It is decoration (`aria-hidden`) and does not number the parts. A part left out of the list keeps the plain
  rule; reordering the list moves the sun.
- **The name at the foot.** The landing footer ends on "FitCarry" (the `brand.name` message) in the display face, as wide
  as the page up to 80rem, cut just under its baseline by the page's bottom edge, the way the horizon cuts the sun. It
  is `aria-hidden`; the header names the site. `SiteFooter` takes optional children for it; other pages are unchanged.
- **Hero sun.** The sun's width is `min(88vw, 30rem, 125cqw)` of the stage (a size container), and the night under the
  horizon is as wide as the sun or the stage, whichever is wider, so no part of the sun shows under the line at any
  width and it stays on the page.
- Nothing moves and nothing is blurred; colours are the brand tokens and the sheet's tints, so the dark scheme
  (ADR 0033) follows. Styles live in `src/app/landing-sheet.css`. No new text and no new pictures.
- `tests/landing-sunpath.test.ts` checks the sun's places against the curve the drawing traces and that every listed
  part draws its path. `e2e/sheet.spec.ts` measures the hero at 960 to 1440 px and on phones down to 320 px (red on the
  old stylesheet at 960 and 320 px), the sun moving along part by part, the name fitting the page and no sideways
  scroll.

## Undo

Empty `sunpath.chapters` to bring back the plain rules; remove the `signoff` paragraph from `src/app/page.tsx`.
