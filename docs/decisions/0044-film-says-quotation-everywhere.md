# 0044 Demo film: the voice says "quotation" on every line, plural too

Status: accepted (2026-12-16)

Menindih: 0038 (the part "Plural 'quotes' and lines already heard right keep their takes").

## Context

ADR 0038 respelled the singular "quote" as "quotation" and kept two takes that Whisper large-v3 had heard right: "five real
quotes" (`sebenar`) and "A quote that fits says so" (`bahasa`). The project's film check asks for no voice line that reads
out "quote" or "quotes" at all, because the cloned voice is not deterministic and those two words are where it went wrong
before.

## Decision

- `sebenar` and `bahasa` say "quotations" and "quotation" in both the caption and the voice, like the other lines.
- Only those two takes were made again (house voice); both still fit their slots, so the film stays 112.5 s.
- The closing take ("FitCarry. Check before you pay.") was heard as "Feed Carry" by Whisper large-v3 in a Depot sandbox
  (it had passed on the host). Four new takes were made and each transcribed at 3, 8 and 16 threads; the one kept is the
  only one heard as "Fitcarry" at all three (2.04 s, still ends before the film does). The others were heard as
  "Feed Carry" or "FitKB".
- Whisper now runs in a Depot sandbox through `berat` (same model, int8, beam 5, 3 threads); two host runs were stopped
  part way.
- The upright cut shares the takes, so it was rendered again too (51 s).
- `tests/film-script.test.ts` fails when any voice line reads out "quote" or "quotes", and counts "quotations" as a quote
  word when it compares captions with what Whisper heard.
- The on-screen scene titles ("Five real quotes, posted in public in Nigeria", "A quote that fits") are not spoken and stay.

## Way back

The previous v3 file (sha256 `4c4ad5b9…`) is kept in the file drop as `fitcarry-demo-v3a.mp4`; `git revert` this change, restore the two takes from the
voice cache and render again.
