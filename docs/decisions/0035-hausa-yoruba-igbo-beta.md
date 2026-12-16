# 0035 Hausa, Yoruba and Igbo as short beta catalogs; Pidgin covers the whole result

Status: accepted (2026-12-14)

Builds on ADR 0023 (Pidgin for short strings) and ADR 0032 (Pidgin second reading).

## Context

FitCarry is for families in Nigeria. Pidgin (beta) carried the verdict, card names and installer questions, but the
reason under each check, the fixes, the chart and Ask FitCarry were English. The round-two judge notes name Nigerian
languages as the gap against the leading entry. Hausa, Yoruba and Igbo are the three largest first languages in
Nigeria. Nobody on the team speaks any of them natively, so long machine-written text in them could be wrong in ways we
cannot see; the product plan keeps them to short strings.

## Decision

- **Pidgin** now carries the whole result: every check's reason (`result.reason.*`), the fixes, the chart, the price
  parts, the disclaimer, and Ask FitCarry's chips, buttons and errors. Ask still answers in English for Pidgin (no
  `meta.languageName`), and the Pidgin `ask.lead` says so.
- **Hausa (`ha`), Yoruba (`yo`) and Igbo (`ig`)** are added to `config/site.json locales` and `partialLocales`. Each
  catalog carries only the verdict banner, every installer question, the page title and the main buttons (try a
  sample, check my quote, next steps, the questions block); everything else falls back to English through
  `translate()`. The switch says "Hausa (beta)", "Yorùbá (beta)", "Igbo (beta)" in every language. Ask answers in
  English. Numbers and naira use `en-NG`.
- The switch follows the order of `config/site.json locales`: English, then the four languages of Nigeria, then Bahasa
  Melayu, because the site is for families in Nigeria (order changed on 2026-12-16; Bahasa Melayu stays complete).
- Product words (inverter, kVA, kWh, surge, charge controller, grid) stay in English inside the translations, as
  Nigerian buyers and installers say them.
- The landing pictures are taken only for the languages in `config/landing.json shots.locales` (en, ms, pcm); any
  other language shows the English pictures, because its result screen is mostly English.
- No Listen clip is made for Hausa, Yoruba or Igbo in this change: those languages play the English clip, labelled
  "Read in English." A clip is added only after the voice model's language list and one test synthesis show it can
  read the language (`config/audio.json clips`).
- Checks before a native speaker reads them:
  - `scripts/pidgin-check.py --locale <pcm|ha|yo|ig>` compares the spelling with BBC News in that language
    (`docs/eval/language-spelling-2026-12-14.md`).
  - `eval/languages/review.ts --model <name>` sends each catalog beside English to a different model through the
    house model router (OpenAI-compatible, `stream: false`, a named model; settings in `config/eval.json
    languageReview`, instructions in `prompts/language-review.md`). A finding is kept only when its quoted text is in
    the string and the fix keeps the English `{placeholders}`; `--apply` writes kept fixes into the catalog. The
    report goes to `docs/eval/languages-<date>.md`.

## Checks

- `tests/i18n.test.ts`: Pidgin covers every key under `result.reason`, `fix`, `chart`, `priceParts`, `disclaimer` and
  `ask`; each of `ha`, `yo`, `ig` is partial, labelled beta in every switch, uses only English keys with the same
  placeholders, has no empty or accusing strings, covers the verdict, every installer question and the main buttons,
  carries nothing outside that subset, and answers Ask in English. Languages without own pictures show English ones.
- `tests/language-review.test.ts` (fake fetch, no network): what is sent, `stream: false`, the named model, kept and
  dropped findings, `--apply`, the report.
- `e2e/languages.spec.ts` (WebKit iPhone 13 and Chromium 1440): for each language, switch from the footer, read the
  title, open sample A, read the verdict and the questions heading, English fallback present, no raw keys; at 320 px
  the Hausa result and the six-language switch have no side scroll and 44 px targets. The footer order equals the
  config order.
- `tests/config.test.ts`: the default language is first and every language of Nigeria comes before the others.

## Way back

Remove `ha`, `yo`, `ig` from `config/site.json locales` (the switch and the cookie stop accepting them; a visitor with
that cookie gets English). The catalogs can stay. The Pidgin strings go with `messages/pcm.json` history.
