# 0038 Demo film v3: the voice says what the captions say, and a What's next scene

Status: accepted (2026-12-15)

Builds on the demo film kit (`video/`, house video kit with the owner's cloned voice, render off the host).

## Context

A transcript check of film v2 (faster-whisper large-v3, the model a judge's tooling is likely to use) heard the cloned
voice say "quote" as "code" or "coat" in 6 of 8 places and "FitCarry" as "Feed Carry" at the close. Captions said one
thing and the voice another. The film also had no "What's next", which the write-up has.

## Decision

- Measured, not guessed (`docs/eval/film-voice-2026-12-15.md`): the respellings "kwote", "kwoht" and "Fit Carry" fail in
  most full sentences; "quotation" is heard right every time. Where the singular is spoken, caption and voice both say
  "quotation" (the everyday word for an installer's quote in Nigeria). Plural "quotes" and lines already heard right keep
  their takes.
- The voice is not deterministic, so each regenerated line's take is the one Whisper heard right.
  `video/dengar.py` writes what Whisper hears per take to `video/dengar.json` with the take's sha256;
  `tests/film-script.test.ts` fails when a caption's quote/quotation/FitCarry words differ from what was heard, when a
  heard text has "coat", "code", "quad" or "Feed Carry", or when the take in the film (`video/JANA.json`) is not the one
  measured.
- New scene "What's next" (98–106.5 s): the write-up's two next steps. The map is the 37 places FitCarry has NASA POWER
  sunlight data for, placed from `data/cities.json` by `video/places.mjs` (settings in `video/filem.json` `peta`), with
  Lagos and Abuja marked. No border is drawn: a hand-drawn border would be a guess.
- The five real quote rows appear within a second of their title. Film length 112.5 s (limit 115, rule 120).

## Way back

The file drop keeps film v2 as `fitcarry-demo-v2.mp4` (sha256 `ef05b8af…`), and the X post and YouTube v2 carry it. To go
back: `git revert` this change and copy that file over `fitcarry-demo.mp4`.
