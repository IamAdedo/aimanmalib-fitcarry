# 0040 An upright cut of the film, made from the same takes

Status: accepted (2026-12-16)

## Context

Instagram, LinkedIn and WhatsApp are watched on an upright phone. The demo film is 1920×1080 and 112.5 s; cropped to 9:16 its
text and device frames fall outside the picture.

## Decision

- A second composition, 1080×1920 and 51 s (limit 60), laid out for the upright frame: opening question, photo reader, answer,
  fix, five real quotes, close. Ask, share and languages stay in the full film.
- `video/reel.mjs` builds it from `video/reel.tmpl` and `video/reel.json`. Voice takes, captions and caption timing are read from
  the film, and the five real quotes from its template, so the two cuts cannot disagree.
- `tests/reel.test.ts` requires every number on screen and in the captions of `docs/launch/reel.md` to be one the film shows or
  says (which `tests/film-script.test.ts` ties to the engine), and the rendered file in `video/REEL.json` to match the sources.
- Text stays between 200 and 1,500 px from the top, clear of the controls Instagram draws over a reel.

## Way back

Delete `video/reel*`, `video/render-reel.sh`, `video/REEL.json`, `tests/reel.test.ts` and `docs/launch/reel.md`. The film is
not touched.
