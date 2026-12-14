# Which Nigerian languages the Listen voice can read, 2026-12-14

ADR 0035 says a Listen clip is added for a language only after the voice model's language list and one test synthesis
show it can read that language. This note records both checks, run at 2026-12-14 14:40 UTC against the voice in
`config/audio.json` (model `eleven_v3`, format `mp3_44100_64`).

## The model's language list

`GET https://api.elevenlabs.io/v1/models`, the `languages` of each model:

| Model | Languages listed | English | Hausa | Yoruba | Igbo |
| --- | --- | --- | --- | --- | --- |
| `eleven_v3` (the one we use) | 74 | yes (`en`) | yes (`ha`) | no | no |
| `eleven_multilingual_v2` | 29 | yes | no | no | no |
| `eleven_flash_v2_5` | 32 | yes | no | no | no |

Nigerian Pidgin has no language code in any of them; the Pidgin clip is read with the English setting (`config/audio.json`).

## One test synthesis

Text: the Hausa page title and the "check before you pay" verdict from `messages/ha.json`
("Ƙiyasin farashin solar ɗinka zai ɗauki gidanka? Ka duba kafin ka biya."), sent once with each `language_code`.
The audio was measured and deleted; nothing was added to `public/audio/`.

| `language_code` | HTTP | Result |
| --- | --- | --- |
| `ha` | 200 | 34,524 bytes, 4.3 s of speech |
| `yo` | 400 | `unsupported_language`: "Model 'eleven_v3' does not support language_code 'yo'." |
| `ig` | 400 | `unsupported_language`: "Model 'eleven_v3' does not support language_code 'ig'." |

## What we did with it

- Yoruba and Igbo stay text only: the voice cannot read them.
- Hausa gets no clip yet. The voice can read it, but the clip reads the whole result (the lead line, the names of the
  failing checks and the first installer question, `src/audio/script.ts`), and the Hausa catalog carries only the
  verdict, the installer questions and the main buttons (ADR 0035). A Hausa clip today would be mostly English words
  in a Hausa voice. It becomes possible once a native speaker has read a fuller Hausa catalog; then one line in
  `config/audio.json clips` (`"locale": "ha", "languageCode": "ha"`) and `scripts/make-audio.ts sample-a-ha` make it.
- Until then the Listen block in Hausa, Yoruba and Igbo plays the English clip, labelled "Read in English."
- Cost: three short requests on the house ElevenLabs plan (about 70 characters billed, the two refused ones bill
  nothing).
