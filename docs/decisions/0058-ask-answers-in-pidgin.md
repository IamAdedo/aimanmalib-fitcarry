# 0058. Ask FitCarry answers in Pidgin on the Pidgin page

Status: accepted (2026-12-17)

Menindih: the Ask line of ADR 0023 and ADR 0035 ("Ask keeps answering in English for Pidgin").

## Context

The Pidgin page (beta) covers the whole result, the Ask chips, buttons, errors and fallback answers, but the answer itself
came in English: `messages/pcm.json` had no `meta.languageName`, so `src/ai/ask.ts` sent `English` as the answer language,
and the Pidgin `ask.lead` said so. A buyer who reads the result in Pidgin then switches language to read the one part
that talks back. ADR 0023 kept Ask in English so the model would not write free Pidgin text no one had checked.

What keeps an answer honest does not depend on its language: every number must come from the engine's tools or the
buyer's case (`src/ai/guard.ts`), or the answer is replaced by a fixed template, and the Pidgin templates already exist.

## Decision

- `messages/pcm.json meta.languageName` = "Nigerian Pidgin"; the Pidgin `ask.lead` no longer says the answer is English.
- `prompts/ask.md` gets one line for Pidgin: BBC News Pidgin spelling, "don't pay yet" stays a clear no, product words,
  units, naira and months unchanged.
- Hausa, Yoruba and Igbo keep English answers (no `meta.languageName` in their catalogs): their text is a short beta subset.
- Golden cases: the three sample-A chips, asked once each in Pidgin on the live site, are frozen in
  `eval/ask/live-2026-12-17-pcm.json` (`eval/ask/record-live.ts --locale=pcm`) and checked by `tests/ask-live-pcm.test.ts`:
  not replaced by the template, every number from the engine, written in Pidgin, the verdict kept.
- If the golden cases fail, this decision is undone and Ask stays English.

## Consequences

Pidgin answers are model-written and no native speaker has read them; they stay under the page's "beta" label. Rollback:
remove `meta.languageName` from `messages/pcm.json`.
