// Server only. Ask FitCarry (PRD 5.5, ADR 0006): a "what if" question about the buyer's quote is answered by running the
// engine through tools, in our own loop of at most config/model.json tasks.ask.maxToolCalls tool calls. The answer passes
// the number guard (src/ai/guard.ts) or is replaced by a fixed template built from the last tool result.
import Anthropic from "@anthropic-ai/sdk";
import { isEmptyChange, type AskChange } from "@/check/change";
import type { Catalog } from "@/check/catalog";
import { toEngineInput, type Draft } from "@/check/draft";
import { runCheck } from "@/engine";
import type { Locale } from "@/config/site";
import { translate } from "@/i18n/translate";
import { askTools, runTool, summary } from "./ask-tools";
import type { Db } from "./db";
import type { ReaderClient } from "./extract";
import { usesOf } from "./extract";
import { polishAnswer } from "./answer-polish";
import { collectNumbers, numbersAreGrounded } from "./guard";
import { checkAllowance, countIp, recordUsage, type Blocked } from "./limits";
import { limitsConfig, loadPrompt, modelConfig } from "./settings";

type StreamParams = Anthropic.Beta.Messages.MessageCreateParamsStreaming;
type Message = Anthropic.Beta.Messages.BetaMessage;
type Param = Anthropic.Beta.Messages.BetaMessageParam;
type Effort = NonNullable<NonNullable<StreamParams["output_config"]>["effort"]>;

export type AskContext = { db: Db; client: ReaderClient | null; ipHash: string | null; now: Date; locale: Locale; catalog: Catalog; build?: boolean };
export type AskFailure = Blocked | "no_key" | "refusal" | "truncated" | "api";
export type AskResult =
  | {
      ok: true;
      answer: string;
      /** True when the model's own answer was replaced by the template (a number not from the engine, or too many tools). */
      guarded: boolean;
      /** The last run_check change, for the "Apply this change" button; null when no change was tried. */
      change: AskChange | null;
      toolCalls: number;
      servedBy: string;
      usd: number;
      stopReason: string | null;
    }
  | { ok: false; reason: AskFailure; detail?: string };

function servedBy(message: Message): string {
  const fallback = (message.usage.iterations ?? []).find((it) => it.type === "fallback_message");
  return fallback && "model" in fallback ? String(fallback.model) : message.model;
}

/** What the model is told about the buyer's case: their answers in engine form plus the current result. */
export function stateBlock(draft: Draft, catalog: Catalog): Record<string, unknown> {
  const input = toEngineInput(draft, catalog);
  const city = catalog.cities.find((c) => c.id === draft.cityId);
  return {
    city: city ? `${city.name}, ${city.state}` : draft.cityId,
    nightHours: draft.nightHours,
    grid: draft.grid,
    quoteTotal: input.quoteTotal ?? null,
    items: input.items,
    loads: input.loads.map((l) => ({ id: l.id, qty: l.qty, watts: l.watts, dayHours: l.dayHours, nightHours: l.nightHours })),
    result: summary(runCheck(input)),
  };
}

/**
 * Keeps an answer within max words. A longer answer ends at its last full sentence inside the limit, so the buyer never
 * reads a figure cut in half ("The fix adds 5…"); only when no sentence ends in the first half are the words cut, with "…".
 */
export function trimAnswer(text: string, max: number): string {
  const trimmed = text.trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length <= max) return trimmed;
  const kept = parts.slice(0, max).join(" ");
  const ends = [...kept.matchAll(/[.!?](?=\s|$)/g)];
  const end = (ends.at(-1)?.index ?? -1) + 1;
  const keptWords = end > 0 ? kept.slice(0, end).split(/\s+/).length : 0;
  return keptWords * 2 >= max ? kept.slice(0, end) : `${kept}…`;
}

function template(locale: Locale, last: { name: string; output: Record<string, unknown> } | null): string {
  if (last?.name === "run_check") {
    const verdict = (last.output.after as { verdict?: string } | undefined)?.verdict ?? "";
    return translate(locale, "ask.fallback.run").replace("{verdict}", translate(locale, `verdict.${verdict}`));
  }
  if (last?.name === "suggest_fix") return translate(locale, "ask.fallback.fix");
  return translate(locale, "ask.fallback.none");
}

export function buildAskRequest(messages: Param[], catalog: Catalog): Omit<StreamParams, "stream"> {
  return {
    model: modelConfig.model,
    max_tokens: modelConfig.maxTokens,
    betas: [modelConfig.fallback.beta],
    fallbacks: modelConfig.fallback.fallbacks as StreamParams["fallbacks"],
    thinking: { type: "adaptive" },
    output_config: { effort: modelConfig.tasks.ask.effort as Effort },
    system: loadPrompt("ask").replaceAll("{maxAnswerWords}", String(limitsConfig.ask.maxAnswerWords)),
    tools: askTools(catalog),
    tool_choice: { type: "auto" },
    messages,
  };
}

export async function askQuestion(question: string, draft: Draft, ctx: AskContext): Promise<AskResult> {
  if (!ctx.client) return { ok: false, reason: "no_key" };
  const allowance = checkAllowance(ctx.db, { task: "ask", ipHash: ctx.ipHash, now: ctx.now, build: ctx.build });
  if (!allowance.ok) return { ok: false, reason: allowance.reason };
  if (ctx.ipHash) countIp(ctx.db, ctx.ipHash, "ask", ctx.now);

  const maxCalls = modelConfig.tasks.ask.maxToolCalls;
  const state = stateBlock(draft, ctx.catalog);
  const language = translate(ctx.locale, "meta.languageName");
  const messages: Param[] = [
    {
      role: "user",
      content: `<case>\n${JSON.stringify(state)}\n</case>\n<answer_language>${language}</answer_language>\n<question>\n${question}\n</question>`,
    },
  ];
  const sources = collectNumbers([state, question]);
  let calls = 0;
  let usd = 0;
  let last: { name: string; output: Record<string, unknown> } | null = null;
  let change: AskChange | null = null;
  let message: Message | null = null;
  let text = "";
  let stopped = false;

  // Rounds: one per batch of tool calls, plus the final answer.
  for (let round = 0; round <= maxCalls; round += 1) {
    try {
      message = await ctx.client.beta.messages.stream(buildAskRequest(messages, ctx.catalog)).finalMessage();
    } catch (error) {
      const detail = error instanceof Anthropic.APIError ? `${error.status ?? "network"} ${error.name}` : "request failed";
      return { ok: false, reason: "api", detail };
    }
    usd += recordUsage(ctx.db, {
      task: "ask",
      model: modelConfig.model,
      servedBy: servedBy(message),
      uses: usesOf(message, modelConfig.model),
      now: ctx.now,
      build: ctx.build,
      stopReason: message.stop_reason,
    });
    if (message.stop_reason === "refusal") return { ok: false, reason: "refusal", detail: message.stop_details?.category ?? undefined };
    if (message.stop_reason === "max_tokens") return { ok: false, reason: "truncated" };

    const uses = message.content.filter((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === "tool_use");
    if (!uses.length) {
      text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
      break;
    }
    if (calls + uses.length > maxCalls) {
      stopped = true;
      break;
    }
    calls += uses.length;
    const results: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = uses.map((use) => {
      const run = runTool(use.name, use.input, { draft, catalog: ctx.catalog, locale: ctx.locale });
      collectNumbers(run.output, sources);
      if (!run.error) last = { name: use.name, output: run.output };
      if (run.change && !isEmptyChange(run.change)) change = run.change;
      return { type: "tool_result", tool_use_id: use.id, content: JSON.stringify(run.output), is_error: run.error };
    });
    // The assistant turn goes back unchanged (thinking blocks included), then all tool results in one user turn.
    messages.push({ role: "assistant", content: message.content }, { role: "user", content: results });
    if (round === maxCalls) stopped = true;
  }

  const answer = text ? trimAnswer(text, limitsConfig.ask.maxAnswerWords) : "";
  const grounded = Boolean(answer) && !stopped && numbersAreGrounded(answer, sources);
  return {
    ok: true,
    answer: polishAnswer(grounded ? answer : template(ctx.locale, last), ctx.locale),
    guarded: !grounded,
    change,
    toolCalls: calls,
    servedBy: message ? servedBy(message) : modelConfig.model,
    usd,
    stopReason: message?.stop_reason ?? null,
  };
}
