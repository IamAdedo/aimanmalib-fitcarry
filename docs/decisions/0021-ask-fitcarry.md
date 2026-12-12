# 0021 Ask FitCarry: what-if questions answered by the engine, behind a number guard

Status: accepted (2026-12-12)

## Context

Judges asked for an AI part that saves the buyer real time, without letting a model judge a quote (ADR 0001). PRD 5.5
describes "Ask FitCarry": the buyer asks "what if I add a 1 HP AC?" and the answer must come from the deterministic
engine, not from the model's own arithmetic. ADR 0006 already chose our own tool loop on the Messages API.

## Decision

- `POST /api/ask` takes the question and the tab's answers (the same `Draft` the form keeps, ADR 0017), checks both with
  zod (`src/ai/ask-input.ts`), and stores nothing but token usage and cost (`usage` table, ADR 0018).
- `src/ai/ask.ts` runs the loop: `claude-opus-5-5` (from `config/model.json`), adaptive thinking, effort `low`,
  `tool_choice: auto` (forced tool choice is a 400 on this model), server-side refusal fallback. Each assistant turn goes
  back unchanged and all tool results of a turn go back in one user message. At most `tasks.ask.maxToolCalls` (3) tool
  calls; a model that wants more is stopped and the template answers.
- Three strict tools (`src/ai/ask-tools.ts`): `run_check` (add or remove appliances, night hours, grid, inverter kVA,
  battery or panel count → the engine's new result), `suggest_fix` (the engine's fix), `explain_rule` (thresholds from
  `config/rules.json`, the "how we checked" text, the current result). Appliance ids are an enum from
  `data/appliances.json`, so the model cannot name an appliance the engine does not know.
- Number guard (`src/ai/guard.ts`): every number in the answer must be a number from the case, the question or a tool
  result, or a rounding of one (also kW/W, ratio/%, millions). Otherwise the answer is replaced by a fixed template
  (`ask.fallback.*`), which has no numbers of its own.
- The answer carries the last `run_check` change. "Apply this change" runs the same `applyChange` (`src/check/change.ts`)
  in the browser, so the result cards update from the engine and the made-up sample mark goes away like any other edit.
- Limits: question length and answer words in `config/limits.json` `ask`; 12 questions per IP per day and the global
  USD caps are the existing `perIpPerDay.ask` and `costUsd` (not raised). The panel is shown under the result only when
  AI is on and a key is set (`src/ai/available.ts`, the same switch as the quote reader).
- The three suggested questions are copy in `messages/*` (`ask.chips`), EN and MS.

## Consequences

- No test calls a model: unit tests use a scripted fake client (`tests/ask.test.ts`), browser tests answer `/api/ask`
  with a frozen reply (`e2e/ask.spec.ts`). Turning the guard off or lifting the tool-call cap makes those tests fail.
- Until a key is set on the server, the live site shows no Ask panel; everything else is unchanged.

## Rollback

Set `aiEnabled` to false in `config/limits.json` (the panel disappears and `/api/ask` answers 503), or revert the commit.
