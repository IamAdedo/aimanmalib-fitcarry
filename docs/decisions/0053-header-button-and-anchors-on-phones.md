# 0053. A compact "Check my quote" and the page's anchors in the header on every width; the hero phone fits a laptop screen

Status: accepted (2026-12-17)

## Context

On a phone the landing header showed only the mark: the three anchors were hidden below 768 px, and nothing in the
header started a check. A reviewer on a phone had to scroll to the hero buttons, and could not jump to the five real
quotes at all, since no anchor pointed at them. On a laptop the hero phone was centred against the whole left column,
lead text included, so its bottom was cut at 1280 × 720 and 1366 × 768 (measured: frame bottom 791 px).

## Decision

- The header (`src/components/landing/Masthead.tsx`) holds the mark, the anchors and one compact outlined
  "Check my quote" (the hero's own message and link, so ha/yo/ig get it in their language). It stays outlined so the
  page keeps one filled button per screen. 44 px tall, like every control.
- The anchors come from `config/landing.json` `nav.links` (message key + target id). "Real quotes" is first and jumps to
  "We checked five real quotes". Below 960 px they sit in a row under the mark that scrolls sideways inside itself, so
  the page never does. One line starts at 960 px, where the longest language (Malay) fits beside the mark and the button
  (measured: 18 px to spare in Chromium, 21 px in WebKit). The first version switched at 768 px and cut the first anchor on tablets, because
  `justify-content: flex-end` pushes overflow to the left, out of scroll reach; an auto margin on the first anchor
  replaces it.
- Below 392 px the mark and button step down a size; below 360 px the name hides visually and the mark carries the brand
  (the link keeps its label), so mark and button never touch at 320 px in any language.
- The header stays as it was in every other way: not sticky, no glass, no backdrop filter (WebKit crashes and the
  menu-inside-glass trap).
- Desktop hero: the phone stands beside the title and buttons only (the lead runs on below the left column), and its
  width shrinks on short windows: `(100svh − 13rem − frame) / picture ratio`, clamped to 14–19rem. The picture ratio is
  passed by `DeviceFrame` as `--shot-tall` from the picture's size in config, so a new screenshot size moves with it.
- `e2e/masthead.spec.ts` checks the button and anchor boxes (≥ 44 px), no overlap and no sideways scroll at 320 px,
  every anchor uncut and clear of the mark at 768, 820, 834, 959, 960 and 1024 px in all six languages,
  that each anchor lands its section at the top, and the whole hero phone inside 1440 × 900, 1280 × 800 and 1280 × 720.

## Undo

Revert the commit: `Masthead` back to the inline header, `nav` out of `config/landing.json`, `landing.nav.quotes` out of
the catalogs. To drop a single anchor, remove its row from `nav.links`.
