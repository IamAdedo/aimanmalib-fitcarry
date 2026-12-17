# Hausa, Yoruba and Igbo Listen clips, measured 2026-12-17

ADR 0051. Candidates made with YarnGPT2 (`saheedniyi/YarnGPT2`, Apache-2.0) from `eval/voice/prepare.ts` and
`eval/voice/run.sh`, run off this machine; each MP3 as it would ship was read back by Whisper large-v3 (Hausa and
Yoruba; it has no Igbo) and Omnilingual ASR CTC 1B (all three). A reading passes when its character error rate is
at most 0.35 and the verdict phrase is heard within an edit distance of 20% of its length
(tone marks removed on both sides). A recogniser is not a native speaker: a pass means the words are there, not
that they sound right.

Passed: ha.

## What each clip reads

The made-up sample's verdict, then the installer-questions title and the first installer question, from keys each
language already has (unit symbols read as words).

- **Hausa** (`ha`): Kada ka biya tukuna. Tambayoyi ga mai saka maka solar: Batiran suna riƙe kusan 2.2 kWh da za ka iya amfani da shi, kuma darenka na buƙatar 5 kWh. Awa nawa za su ɗore bayan duhu?
- **Yoruba** (`yo`): Má ṣe sanwó síbẹ̀. Ìbéèrè fún ẹni tí yóò ṣe iṣẹ́ sólà rẹ: Àwọn bátírì náà ní nǹkan bí 2.2 kWh tí o lè lò, alẹ́ rẹ sì nílò 5 kWh. Wákàtí mélòó ni wọ́n máa pẹ́ lẹ́yìn tí ilẹ̀ bá ṣú?
- **Igbo** (`ig`): Akwụla ụgwọ ugbu a. Ajụjụ ị ga-ajụ onye na-etinye gị solar: Batrị ndị ahụ na-ejide ihe dị ka 2.2 kWh ị nwere ike iji, abalị gị chọkwara 5 kWh. Awa ole ka ha ga-adịgide mgbe chi jiri?

## Readings

| Clip | Seconds | Bytes | Recogniser | CER | Verdict error (no spaces) | Result |
| --- | --- | --- | --- | --- | --- | --- |
| `ha-1-hausa_female2` | 12.21 | 98264 | whisper | 0.237 | 0.316 (0.250) | fail |
| `ha-2-hausa_male2` | 11.71 | 94293 | whisper | 0.203 | 0.263 (0.062) | fail |
| `yo-1-yoruba_female2` | 7.39 | 59603 | whisper | 0.708 | 0.438 (0.308) | fail |
| `yo-2-yoruba_male2` | 11.85 | 95338 | whisper | 0.302 | 0.375 (0.462) | fail |
| `ha-1-hausa_female2` | 12.21 | 98264 | omni | 0.140 | 0.211 (0.188) | fail |
| `ha-2-hausa_male2` | 11.71 | 94293 | omni | 0.174 | 0.105 (0.062) | pass |
| `ig-1-igbo_female2` | 11.41 | 91786 | omni | 0.396 | 0.333 (0.333) | fail |
| `ig-2-igbo_male2` | 11.61 | 93457 | omni | 0.311 | 0.333 (0.333) | fail |
| `yo-1-yoruba_female2` | 7.39 | 59603 | omni | 0.748 | 0.438 (0.308) | fail |
| `yo-2-yoruba_male2` | 11.85 | 95338 | omni | 0.282 | 0.250 (0.308) | fail |

## What was heard

- `ha-1-hausa_female2`, whisper: `Tukuladakadia tukulatambo yu i domesaka mokasula obatirin sunarike kosan 2.2 kilowatt hours, e zaka i amfani di shi kumadaran kana bukater 5 kilowatt hours awa na zasuguri bayandu.`
- `ha-2-hausa_male2`, whisper: `Hadaka biyatu ku natomba yoyi gama isaka mwaka sula batira suna ariki ukosantu pon 2 kilowatt hours. Dazaka iya amfani deshi kuma deranka nabu katar 5 kilowatt hours awa no zasubore bayendu.`
- `yo-1-yoruba_female2`, whisper: `Așe, s-o osi bebeni, fănițile, și iși așa la rea. O bati mi-o muncă, anpi ciupăi, ciupi roați. Tăi!`
- `yo-2-yoruba_male2`, whisper: `Fwen shi so wo sibe iberi, fwen iti yo shi ishe sholare a, wabati li no, nin kombi 2.2 kilowatt hours, ti yu li lua lere, si nyi lua 5 kilowatt hours, waka timelon woma apele iti ile bashi.`
- `ha-1-hausa_female2`, omni: `adaka biya tukulla tambayoyi gamai saka maka sola baturan suna rike kusan tw kilowart hours da zaka iya amfani da shi kuma daranka na bukatar ie kilowart hours awnawa za su ɗori bayan du`
- `ha-2-hausa_male2`, omni: `hadaka biya tukuna tambayoyi gamai saka maka so labarutara suna rike kusan twpntw kiloworkhours da zaka iya amfani da shi kuma daranka na buka tarfi kilowork hours awano wa za su dora bayan duwo`
- `ig-1-igbo_female2`, omni: `okwuro ugbo gbuajiti ga doyenetie disola batry ndi amun ejidehe di ka tn kiro ata wasikiji abalede chokpaara fie kiro wata wasa wole kaha ga digige mbe chijiji`
- `ig-2-igbo_male2`, omni: `akpụlo gwuugbo ajutu ga aju onyeneti eji solabater ndi ahu ma ejidi ihe di ka tp kilowat awas ewere ke iji abalidi chopara ie kilowat awas awuole ka ha gadidi de n gbe chiji`
- `yo-1-yoruba_female2`, omni: `ashe sa wọsi gbeberi feni tileseshẹshalare awọ batinni katutukeatt`
- `yo-2-yoruba_male2`, omni: `wo ṣe sọwó síbẹ̀ ìgbéèrè fún ẹni tí yó ṣe iṣẹ ṣọlá rẹ̀ àwọn báterì náà ní nǹkan bí kl  tí ú lè lu alẹ̀ rẹ̀ sí yín lu kl wákàtí mélò ni wọn máa pé lẹ́yìn tí ilẹbá ṣ`

## Outcome

- Hausa: passes; candidate clip `ha-2-hausa_male2` (94293 bytes, kept outside the repository until it is wired in).
- Yoruba: no clip passed; the language stays text only and plays the English clip.
- Igbo: no clip passed; the language stays text only and plays the English clip.

## Tools and licences

- YarnGPT2 model: Apache-2.0. Its prompt helper and stock voice prompts (github.com/saheedniyi02/yarngpt) have no
  licence file; they ran inside the job only and nothing from them is in this repository. The stock voices are
  the model's training speakers, not an imitation of a known person.
- WavTokenizer decoder (MIT), outetts 0.2.3 (Apache-2.0), uroman (asks to be acknowledged when used: it romanises
  the text for the model), faster-whisper (MIT) with Whisper large-v3, Omnilingual ASR (Apache-2.0, code and models).
- Versions: yarngpt 8bb0eb27d307f4b5903149e24ecc1bd3caa4af2d; wavtokenizer 7450020c154f6aba033cb8651466cb79cb1b1cdd10ea64eaba68e7871cabcc5a; fairseq2 0.6; omnilingual-asr 0.1.0; torch 2.8.0; torchaudio 2.8.0.
- Cost: no paid API; about 10 minutes on a rented build machine.
