# Hausa, Yoruba and Igbo Listen clips, measured 2026-12-18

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
| `ha-1-hausa_female2` | 12.21 | 98264 | whisper | 0.251 | 0.316 (0.250) | fail |
| `ha-2-hausa_male2` | 11.71 | 94293 | whisper | 0.198 | 0.211 (0.125) | fail |
| `yo-1-yoruba_female2` | 7.39 | 59603 | whisper | 0.678 | 0.438 (0.308) | fail |
| `yo-2-yoruba_male2` | 11.85 | 95338 | whisper | 0.257 | 0.312 (0.385) | fail |
| `yo-3-yoruba_female1` | 13.75 | 110594 | whisper | 0.431 | 0.562 (0.615) | fail |
| `yo-4-yoruba_male1` | 4.91 | 39750 | whisper | 1.000 | 1.000 (1.000) | fail |
| `yo-5-yoruba_male3` | 3.67 | 29928 | whisper | 0.916 | 0.812 (0.846) | fail |
| `ha-1-hausa_female2` | 12.21 | 98264 | omni | 0.145 | 0.211 (0.188) | fail |
| `ha-2-hausa_male2` | 11.71 | 94293 | omni | 0.174 | 0.053 (0.062) | pass |
| `ig-1-igbo_female2` | 11.41 | 91786 | omni | 0.396 | 0.278 (0.333) | fail |
| `ig-2-igbo_male2` | 11.61 | 93457 | omni | 0.302 | 0.333 (0.333) | fail |
| `ig-3-igbo_female1` | 15.65 | 125849 | omni | 0.264 | 0.222 (0.267) | fail |
| `yo-1-yoruba_female2` | 7.39 | 59603 | omni | 0.748 | 0.438 (0.308) | fail |
| `yo-2-yoruba_male2` | 11.85 | 95338 | omni | 0.287 | 0.250 (0.308) | fail |
| `yo-3-yoruba_female1` | 13.75 | 110594 | omni | 0.460 | 0.500 (0.538) | fail |
| `yo-4-yoruba_male1` | 4.91 | 39750 | omni | 0.926 | 0.500 (0.462) | fail |
| `yo-5-yoruba_male3` | 3.67 | 29928 | omni | 1.000 | 1.000 (1.000) | fail |

## What was heard

- `ha-1-hausa_female2`, whisper: `Uleda kebiya tuku latombo yu i do me saka moka sula oba tere sona rike kosan 2.2 kilowatt hours, de zaka i amfani de shi puma delen ka ane buka tere 5 kilowatt hours awa na za suguri ba endu.`
- `ha-2-hausa_male2`, whisper: `Hada kabyatukuna tombayoi gama isaka mwaka sula batira sunariki ukosantu pon 2 kilowatt hours dezaka iya amfani deshi kuma deranka nabu katar 5 kilowatt hours awa no zasubore bayendu.`
- `yo-1-yoruba_female2`, whisper: `Așe, s-o osi bebeni, fănițile, și iși așa la rea. O bati în nomi, că-n fițu, pe-n fițu, te roați. Tăi!`
- `yo-2-yoruba_male2`, whisper: `Fwa shi so wo sibe ibe re, fwa eni ti yo shi ishe shola re a, wabati li no, nin kombi 2.2 kilowatt hours, ti yu li lua le re, si nyi lua 5 kilowatt hours, waka ti me lo nu wama ape le yi ti le bashi.`
- `yo-3-yoruba_female1`, whisper: `Awa batil ino ni pobi 2.2 kilowatt hours, ti o le lo a le re, si ni lo 5 kilowatt hours, ti o le lo a le re, si ni lo 5 kilowatt hours, waka ti ne lo ni woma apwele iti nye basu.`
- `yo-4-yoruba_male1`, whisper: `হা শে সো বো সে বে বে ফে নে চে শে আ মে`
- `yo-5-yoruba_male3`, whisper: `Thank you for watching.`
- `ha-1-hausa_female2`, omni: `adaka biya tukulla tambayoyi gamai saka maka sola baturan suna rike kusan tw kilowart hours da zaka iya amfani da shi kuma daranka na bukatar i kilowart hours awnawa za su ɗori bayan du`
- `ha-2-hausa_male2`, omni: `hada ka biya tukuna tambayoyi gamei saka maka so labarutara suna rike kusan twpntw kilowork hours da zaka iya amfani da shi kuma daranka na buka tarfa kilowork hours awano wa za su dora bayan duwo`
- `ig-1-igbo_female2`, omni: `okwuro ugbo gbu ajiji ga doyeneetie disola batry ndi amun ejidehe di ka tu kiro ata wasikiji abalede chokpaara fie kiro ata asa wole kaha ga digigembe chijii`
- `ig-2-igbo_male2`, omni: `akpụlo gwuugbo ajutu gaaju onyeneti eji solabatery ndi ahu ma ejidi ihe di ka t pt kilowat awas ewere ke iji abalidi chopara ie kilowat awas awuole ka ha gaadidi de n gbe chiji`
- `ig-3-igbo_female1`, omni: `akwula ugbo ugwo ugwá ájuchi ja jonyi le tinyeji sola batter ndiahunijide iye di ka tw ponttw kilowat hours inuri kiji ábaleji chọkpaara five kilowat hours awole ka ha ga dijide ngbechiji`
- `yo-1-yoruba_female2`, omni: `ashe sa wọsi gbeberi feni tieseshẹshalare aọ batinn kattu keewatt`
- `yo-2-yoruba_male2`, omni: `wo ṣe sọwó síbẹ̀ ìgbéèrè fún ẹni tí yó ṣe iṣẹ ṣọlá rẹ̀ àwọn báterì náà ní nǹkan bí kl  tí ú lè lu alẹ̀ rẹ̀ sí yín lu kl  wákàtí mélò ni wọn má pé lẹ́yìn tí ilẹbá ṣ`
- `yo-3-yoruba_female1`, omni: `ọsi o ṣe iṣẹ́ ṣọ́lá rẹ àwọn bátili naà ni po bi kilowat awas tí olè lò alẹ rẹ sí nilo  kilowat ws ti olè lo alẹ́ rẹ sí nilo  kilowat aws wákati nélò ni wọ́n ma pẹlẹ yi ti ye vasu`
- `yo-4-yoruba_male1`, omni: `hasi sowosippfnicisi `
- `yo-5-yoruba_male3`, omni: ``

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
- Cost: no paid API; one run on a rented build machine.
