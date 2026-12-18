# 0051. Hausa, Yoruba and Igbo Listen clips are measured before they ship

Status: accepted (2026-12-17)

Builds on ADR 0035 (Hausa, Yoruba and Igbo in beta) and the voice check in `docs/eval/voice-languages-2026-12-14.md`.

## Context

The Listen clip exists in English and Pidgin only. The ElevenLabs model we use reads Hausa but refuses Yoruba and
Igbo (`unsupported_language`). YarnGPT2 (`saheedniyi/YarnGPT2`, Apache-2.0) is a small open text-to-speech model
trained on Nigerian voices in Hausa, Yoruba, Igbo and English. Nobody on the team speaks these languages, so a clip
cannot be judged by ear; a clip that says the wrong thing is worse than no clip.

## Decision

- What a clip says comes from keys each language already has: the made-up sample's verdict, the title of the
  installer questions and the first installer question (`eval/voice/prepare.ts`). Nothing is translated for audio.
- Each language gets one candidate per configured voice (two voices, so two tries), made with YarnGPT2 off this
  machine. Model, voices, generation settings and thresholds live in `config/eval.json` `nigerianVoice`.
- Each MP3 as it would ship is read back by two speech recognisers: Whisper large-v3 (Hausa and Yoruba; Whisper has
  no Igbo) and Meta's Omnilingual ASR CTC 1B (all three). A language passes when one clip, read by either
  recogniser, is within a character error rate of 0.35 of the words read and the verdict phrase is heard within an
  edit distance of 20% of its length. Tone marks are removed on both sides before comparing, because the recogniser,
  not the voice, decides how tones are spelt.
- Only passing languages may get a clip, labelled beta, and the README credits name YarnGPT2 and uroman (used by its
  prompt helper). Languages that fail keep playing the English clip with "Read in English", as today.
- The report (`docs/eval/voice-nigerian-<date>.md` and `.json`) keeps every reading, pass or fail.
  `tests/voice-eval.test.ts` fails when the words a clip would read change, so a stale measurement cannot stand.
- YarnGPT2's prompt helper and stock voice prompts (`github.com/saheedniyi02/yarngpt`) carry no licence file. They are
  run as a tool inside the job and nothing from them is kept in this repository. The stock voices are the model's
  own training speakers, not an imitation of a known person.

## Consequences

- Run 2026-12-17 (`docs/eval/voice-nigerian-2026-12-17.md`): Hausa passed; Yoruba and Igbo did not, because in both
  tries the verdict phrase came back too far from the words read (in Yoruba the "Má", the "don't", was lost). They
  stay text only.
- Run 2026-12-18 (`docs/eval/voice-nigerian-2026-12-18.md`): every stock Yoruba and Igbo voice in the YarnGPT2 helper
  was tried (five Yoruba, three Igbo), thresholds unchanged. None passed: the closest were Igbo `igbo_female1` (CER
  0.264, verdict 0.222) and Yoruba `yoruba_male2` (CER 0.287, verdict 0.250). Yoruba and Igbo stay text only; Hausa
  passed again with the same voice. The tests now read every run, and a shipped clip must be the chosen candidate of
  a run that passed its language.
- A recogniser hearing the words is not a native speaker hearing them. The clip stays "beta, no native speaker has
  checked this yet" until one does.
- Undo: remove the clip's line from `config/audio.json` (the English fallback returns), or drop a language from
  `nigerianVoice.locales`.
