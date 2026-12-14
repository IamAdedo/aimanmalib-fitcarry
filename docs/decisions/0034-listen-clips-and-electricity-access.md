# 0034 Listen clips for a sample's result, and electricity access in "Why it matters"

Status: accepted (2026-12-14)

Builds on ADR 0019 (landing page), ADR 0023 (Pidgin beta) and ADR 0033 (dark scheme).

## Context

Many buyers hear a quote before they read one: the installer talks it through, a relative forwards a voice note. The
result page was text only. Separately, "Why it matters" had three sourced figures (petrol price, generator fuel use,
the rainy-season sun gap) but nothing on how many people have no power at home, which is the reason a family buys
solar at all.

## Decision

- **Listen.** `config/audio.json` names the clips (sample, language, voice, size limit, unit words). The words come
  from the engine run and `messages/<locale>.json` `listen.script` (lead line, verdict, the checks that fail, the first
  installer question) through `src/audio/script.ts`. `scripts/make-audio.ts` reads them once with the ElevenLabs voice
  in the config and writes `public/audio/<id>.mp3` and `data/audio/clips.json` (transcript, words read, seconds,
  bytes, sha256). Static files: no AI call and no cost on a visit. `tests/audio.test.ts` reruns the engine and fails
  when the result or the wording changed and the clip was not made again.
- Clips: sample A in English and in Pidgin. ElevenLabs has no Nigerian Pidgin language code; the Pidgin clip uses the
  same voice with the English setting, checked by reading both clips back with ElevenLabs speech-to-text (words matched
  the transcript). Malay has no clip; it plays the English clip and says "read in English".
- The block shows the full transcript under the button (nobody has to play it to know what it says) and loads nothing
  until pressed (`preload="none"`). It appears under the samples on the landing page and under a sample's result on
  /check while the form still holds the sample; an edit drops the sample and the clip with it.
- **Electricity access.** `data/access.json` holds the World Bank World Development Indicators figures for Nigeria in
  one year (access to electricity, % of population; population total). The landing page works out the people without
  power from them and links the indicator's API record, which shows the figure itself.

## Undo

`config/audio.json` `"enabled": false` hides every Listen block without a deploy of new code paths. Removing the
`access` row from `WhyItMatters` (one line) takes the figure off the page; the data file can stay.
