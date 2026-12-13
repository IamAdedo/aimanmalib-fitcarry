# 0027 Golden quotes drawn from JSON, documents committed

Status: accepted (2026-12-13)

## Context

Spec section 5.4 asks for eight made-up quotes, drawn from JSON so the right answer is exact, with a phone-photo variant
made with ImageMagick, and a scorer (`npm run eval:extract`) for the H2 goal: at least 95% of main fields right and every
inverter, battery and panel line with the right category and quantity. The documents can be drawn again by a script or
stored; one of the two has to be chosen.

## Decision

- Sources are `eval/extract/src/*.json`: installer, date, layout and `truth`, the reading a perfect reader returns. The
  documents print only numbers taken from `truth`; a test checks that every unit price and the total appear in each one.
- `npm run eval:render` draws them into `eval/extract/docs/` (Chromium screenshot for PNG, Chromium print for PDF, a text
  file for the WhatsApp chat) and the files are **committed**. The eval then reads the same bytes on every run, so the
  read cache (keyed on the file's hash, ADR 0018) works across rounds and the eval needs no browser. They add about 870 KB.
- The phone photo is made with `sharp`, not ImageMagick: ImageMagick is not installed where the site is built, and `sharp`
  is already a dependency. Steps: dim, rotate 3° on a grey table, blur, fixed-seed grain, JPEG quality 70 (values in the
  source file). `sharp` has no perspective warp, so the photo is tilted but not keystoned.
- The handwritten quote uses Caveat (SIL Open Font License, `@fontsource/caveat`, dev dependency only).
- Scoring (`eval/extract/score.ts`, settings in `config/eval.json`): a main field counts when the truth has a value;
  numbers match within 0.5%. Lines are paired by category first, then by agreeing numbers, so line order does not matter
  and a line read under the wrong category loses only its category point. A value read where the document shows none is
  reported as a guess, and extra lines are counted, both next to the score, not in it.
- `npm run eval:extract` runs through the real quote reader (same prompt, schema, cache and limits as the site) with
  spend logged as build use, so `costUsd.build` stops it. The report goes to `docs/eval/extract-<date>.md`.

## Consequences

- Unit tests run the whole eval with a fake client: perfect answers score 100%, one changed field scores less and is named.
- Changing a source or `eval/extract/layout.json` means running `npm run eval:render` and committing the new documents.

## Rollback

Delete `eval/extract/docs/` and render before each eval; nothing else depends on the stored files.
