# 0023 Pidgin for short strings: a partial third language that falls back to English

Status: accepted (2026-12-12)

Overrides: the product plan's "no Pidgin, Hausa or Yoruba during the event" line (scope 3.3), for short strings only.

## Context

FitCarry is for buyers in Nigeria, where Nigerian Pidgin is the language most people share across regions. The site was
English and Bahasa Melayu only. The round-one judge notes name a Nigerian language as a gap against other entries. The
product plan kept Pidgin out because machine-written long text in a language nobody on the team speaks natively can be
wrong in ways we cannot see.

## Decision

- Add `pcm` (Nigerian Pidgin) to `config/site.json locales` as a **partial** language (`partialLocales`). The switch shows
  "Pidgin (beta)".
- `messages/pcm.json` carries only short strings: the verdicts, card names and status chips, the installer questions,
  the sample labels, the step names and main buttons, the landing title and hero buttons, the share and WhatsApp buttons.
  Every other key (how each check works, FAQ, long explanations) falls back to English through `translate()`.
- Ask FitCarry keeps answering in English for Pidgin (no `meta.languageName` in `pcm.json`), so the model never writes
  free Pidgin text.
- Numbers, naira and month names use the Nigerian English format (`config/site.json localeTags.pcm = en-NG`). All four
  places that formatted by language now read `localeTag()` from config instead of their own `ms ? … : …` test.
- Spelling follows BBC News Pidgin (di, dis, dey, wey, wetin, fit, pass, happun, tins). `scripts/pidgin-check.py` reads
  BBC News Pidgin's front page and linked articles and lists every word in `pcm.json` not seen there; the run is in
  `docs/eval/pidgin-check-2026-12-12.md`.
- The landing page's device frames get Pidgin pictures (`public/landing/result-*-pcm.png`, `scripts/readme-shots.ts
  <base> pcm`).

## Checks

- `tests/i18n.test.ts`: every `pcm` key exists in English with the same `{placeholders}`; no empty strings or accusing
  words; the verdicts, installer questions, sample labels and main buttons are covered; a missing key shows English;
  every language has a switch label, an Intl tag and its own landing pictures. Emptying the Pidgin catalog turns the
  fallback test red.
- `e2e/pidgin.spec.ts` (WebKit iPhone 13 and Chromium 1440): switch to Pidgin, open sample A, read "No pay yet" and the
  installer questions, English fallback text present, no raw keys, no side scroll at 320 px, switch back to English.

## Way back

Remove `pcm` from `config/site.json locales` (the switch and the cookie stop accepting it; the file can stay). Strings are
reviewed by a native speaker when one is available; until then the switch label keeps "(beta)".
