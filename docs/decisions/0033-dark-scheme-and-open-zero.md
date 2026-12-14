# 0033 Dark scheme on the paper sheets, and digits with an open zero

Status: accepted (2026-12-14)

Builds on ADR 0012 (brand tokens) and ADR 0019 (landing page).

## Context

The page has always been night around a paper sheet. A phone set to dark still got a bright sheet at night, which is
when a family reads the check (lights off, generator off). Separately, the body face (Atkinson Hyperlegible) draws its
zero with a slash, so every price and wattage read "4,Ø00 W"; the face has no unslashed alternate (its only digit
features are `tnum`, `pnum` and `frac`).

## Decision

- `config/brand.json` gains a `dark` set: `paper` (the sheet), `night` (ink on it), `lift` (field surface) and the three
  status tones, lighter so they stay legible as text. `lift` also joins the light set (white), so field tints no longer
  mix a colour literal.
- `brandStyle()` exposes three families of custom properties: `--color-*` (what components read), `--brand-*` (the
  light values, fixed) and `--dark-*`. Under `@media (prefers-color-scheme: dark)`, `globals.css` points the `--color-*`
  of `.paper` and `.sheet__paper` at `--dark-*`; every tint mixed from paper and night follows because the tint
  declarations are evaluated on those elements too. The night bar, hero, sun and the Ask panel (`--brand-*`) do not
  change. Text on a sun fill reads `--on-sun` (the brand night) in both schemes.
- `viewport.colorScheme` is `light dark`.
- Digits come from the display face (Bricolage Grotesque, open zero) through a third `next/font` face limited to
  `U+0030-0039` with no fallback face, placed first in the body stack. Letters keep the body face.

## Undo

Remove the `@media (prefers-color-scheme: dark)` block in `globals.css` (the dark set is then unused), and drop
`--font-digits` from the body stack. Nothing else depends on either.

## Checks

`tests/dark.test.ts` computes contrast from `config/brand.json` (ink, soft ink, field text and status tones at AA on the
dark sheet; brand night on sun), and checks the wiring (every dark colour swapped, no colour literal in tints, digit face
limited to digits). `e2e/dark.spec.ts` emulates the dark scheme on `/`, step 1, step 2 and a sample result, checks the
sheet colour and WCAG AA for every visible text against its painted ground, and no sideways scroll at 320 px.
