# 0060. Demo film v4: the paper photo, the real pair, no long gaps

Status: accepted (2026-12-17)

Builds on ADR 0038 (the voice says "quotation") and ADR 0059 (the real pair in Compare).
Supersedes: the closing take chosen in ADR 0044 (see below).

## Context

The v3 film (112.5 s) had about 31 s of silence between voice lines, said "I take a photo" over a digital table, never showed
Compare, and showed the night battery sum as a small card that is hard to read on a phone.

## Decision

- Order: opening, photo, answer, fix, five real quotes, the real pair in Compare, Ask, the numbers, share, languages, what's
  next, close. The five real quotes now come before 48 s. Gaps between voice lines are at most about 1.05 s; only the closing
  card holds silence (about 3 s). Length 103.0 s.
- Photo scene: the phone is a camera on the photo that "No quote to hand? Try ours" sends (`public/try/quote-a.jpg`, saved
  byte for byte as `video/assets/try-photo.jpg`), then the reader's answer for that photo on the live site and its first line
  with the words it came from. `video/tangkap-v4.mjs` makes these captures and the Compare capture, and records what the page
  said in `video/assets/tangkap-v4.json`.
- New voice line "banding": two real packages from one installer, the smaller one Don't pay yet, the bigger one Check before
  you pay, its battery lasts the night. It names only what the result cards show (the Panels and Safety cards ask; the line
  does not say the panels pass). Chips show the two stated totals and 8.3 kWh usable against 5.0 kWh for the night.
- The numbers scene shows one line: 2.16 kWh ÷ 5.04 kWh × 12 h = 5.1 h, two decimals so the sum visibly holds.
- The closing take is read as "FitCarry... Check before you pay.": faster-whisper large-v3 heard the ADR 0044 take and three
  fresh takes of the closing line as "Feed Carry" on 17 Dec, and this one as FitCarry. The caption is unchanged.
- `tests/film-v4.test.ts` reruns the engine on the pair and checks the chips, the voice line, the live capture, the order of the
  lines inside their scenes and the length; `tests/film-script.test.ts` checks the photo capture and the sum line.

## Way back

The v3 film stays in the file drop history as `fitcarry-demo-v3.mp4`; `git revert` of the v4 commit restores the v3 template,
script and timings.
