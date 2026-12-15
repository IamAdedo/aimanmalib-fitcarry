# Demo film voice: what a transcript hears (2026-12-15)

Tool: faster-whisper 1.2.1, model large-v3, CPU int8, beam 5, language en (`video/dengar.py`, run through `berat`).
Voice: the house cloned voice, ElevenLabs `eleven_v3` (`video/garis.json`). ADR 0038.

## Film v2 (105 s, sha256 ef05b8af…)

| Line | Caption says | Heard |
|---|---|---|
| buka | This solar quote costs | This solar **coat** costs |
| isi | a photo of the quote … This made-up quote | a photo of the **code** … This made-up **code** |
| baiki | make the quote work | make the **code** work |
| angka | Same quote, same answer | Same **code**, same answer |
| tutup | FitCarry. Check before you pay. | **Feed Carry**. Check before you pay. |

"quote" heard right 2 of 8 times (sebenar "quotes", bahasa "A quote that fits").

## Spellings tried for the voice (full sentences unless noted)

| Read as | Heard right | Takes |
|---|---|---|
| kwote | 2 of 2 short phrases; 2 of 5 full lines (buka, isi, baiki heard coat/code) | 7 |
| kwoht, kwoat, kwowt | 1 of 5 (the rest heard "quad") | 5 |
| quotation | 10 of 10 (buka, isi, baiki, angka × 2 takes, plus angka and baiki trial takes) | 10 |
| Fit Carry / Fit-Carry / Fitt Carry | 1 of 8 | 8 |
| This is FitCarry | 0 of 2 | 2 |
| FitCarry (as written) | 1 of 2 | 2 |

The voice is not the same twice: the same text gives different takes. Each regenerated line keeps a take the
transcript heard right.

## Film v3 (112.5 s, sha256 4c4ad5b9…)

Per take (`video/dengar.json`): every quote, quotes, quotation and FitCarry in the captions is heard; no "coat", "code",
"quad" or "Feed Carry". Whole film transcript: quotation 5, quote 2, quotes 1, FitCarry 3, coat/code 0.
Left as heard: "Pidgin" as "Pigeon" (same sound), "1 HP" as "1hp".

Measured on the final file: 112.5 s video, 112.49 s audio, −16.5 LUFS, −3.5 dBTP (`video/JANA.json`).
