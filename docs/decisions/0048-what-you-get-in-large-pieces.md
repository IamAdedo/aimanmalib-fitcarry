# 0048. "What you get": three large pieces of one result, with numbered notes

Status: accepted (2026-12-16)

Builds on ADR 0047 (a screen for every step) and ADR 0045 (WebP copies).

## Context

"What you get" showed the whole result page in a drawn browser window. On a phone its text came out at about 4 px, so the
picture said "there is a page" and nothing about the answer. The notes beside it did not point at anything in it.

## Decision

- Three pieces of sample A's result replace it: the verdict band, the night battery check with "How we checked" open, and
  the year chart. Each is cut from the live site on an iPhone 13 (WebKit), so on a 390 px phone the smallest words in the
  pictures are more than 13 px. English, Malay and Pidgin, light and dark; `config/landing.json` `crops` names the parts.
- Numbered tabs stick out of the edge of each picture, like index tabs on paper, and a note with the same number says what
  the line is for. The notes are page text (`landing.gets.<id>.notes`), so they translate and a screen reader reads them.
  `npm run shots` measures where each tab goes, per language, into `data/landing-crops.json`.
- The Pidgin page gets this whole section in Pidgin.
- The chart's month letters were about 9 px on an iPhone 13. They are now 15 px there and 12 px at 320 px, on the result
  page too, not only in the picture.
- The 75-character line limit is now checked in English, Malay and Pidgin, and at 820 px wide. It found two lines past the
  limit (the hero's lead and the Listen text); both follow `--read` now.

## Way back

Revert this commit; the browser picture comes back with it. No data or engine change.
