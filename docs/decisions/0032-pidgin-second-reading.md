# 0032 Pidgin strings: a second reading by the model as reviewer

Status: accepted (2026-12-14)

Builds on ADR 0023 (Pidgin for short strings).

## Context

ADR 0023 added Nigerian Pidgin for short strings, checked spelling against BBC News Pidgin, and left a second reading
for when the Anthropic key was set. The key is set now. Nobody on the team speaks Pidgin natively, so a reading that
looks for wrong meaning matters more than one that looks for spelling.

## Decision

- `eval/pidgin/review.ts` sends every string in `messages/pcm.json` beside its English source to the model in
  `config/model.json`, with reviewer instructions in `prompts/pidgin-review.md` (it did not write the strings; list only
  real problems: meaning, unnatural, spelling, tone). Settings (effort, problem kinds, report place) are in
  `config/eval.json pidginReview`.
- The answer is structured JSON. A finding is used only when its quoted text is found in the Pidgin string and the
  corrected string keeps the English `{placeholders}`; the rest are counted as dropped in the report.
- Spend is logged as build use and stops at `config/limits.json costUsd.build`.
- The run on 14 December flagged seven strings (four on meaning); they and three from an earlier run that day were
  applied. Report: `docs/eval/pidgin-review-2026-12-14.md`.

## Checks

`tests/pidgin-review.test.ts` (fake client, no API call): every Pidgin string is sent with its English source; the
problem kinds come from config; a finding quoting one sentence is applied inside the full string, and one with an
unknown key, text not in the string or a changed placeholder is dropped; spend is logged as build use; the report names
each kept finding.

## Way back

Delete `eval/pidgin/`, `prompts/pidgin-review.md`, the `pidginReview` block and the test. The string changes stay or go
with `messages/pcm.json` history. The switch keeps "(beta)" until a native speaker reads the strings.
