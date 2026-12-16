# 0047. "How it works": a real screen for every step, and a readable line

Status: accepted (2026-12-16)

Builds on ADR 0019 (landing story) and ADR 0045 (WebP copies).

## Context

Only step 1 of "How it works" had a picture. Steps 2 and 3 were text, so a visitor who scrolled past the words did not see
how the home is entered or what comes out. The step 1 picture was an older capture with slashed zeros, in English for
every language and light in the dark scheme. Small text was 15 px, and lists on a 1440 px screen ran to 107 characters.

## Decision

- Each step has its own phone: the inverter line the live reader filled in, the family house with its appliances, and the
  answer for sample A. They are captures of the live site on an iPhone 13 (WebKit), in English, Malay and Pidgin, light and
  dark. `config/landing.json` `shots.quote|home|result` holds the files and which part of the page is on screen.
- The quote that "Try ours" sends (`slip`) lies over the top of the first phone, so the paper and the line read from it are
  seen together. The caption says the quote is made up.
- `npm run shots` takes every landing picture in one run and makes the WebP copies. Run with plain `node`, the script had
  stopped resolving its WebP helper. It waits for the form to say it is ready before it taps.
- Pictures in device frames decode with the page (`decoding="sync"`). With `async`, WebKit left the lower phones blank in
  full-page captures.
- Landing text is at least 16 px and at most 75 characters a line (`--read`), checked in the browser by
  `e2e/home.spec.ts`.

## Way back

Revert this commit; the old step 1 pictures come back with it. No data or engine change.
