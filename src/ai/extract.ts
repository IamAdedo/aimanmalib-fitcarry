// Server only. Reads one quote with the model and returns validated, masked JSON (PRD 5.4, ADR 0001, 0003-0005, 0007).
// The model only reads; every judgement is made later by the deterministic engine.
import Anthropic from "@anthropic-ai/sdk";
import type { Db } from "./db";
import { sha256, type Prepared } from "./input";
import { checkAllowance, countIp, recordUsage, type Blocked, type TokenUse } from "./limits";
import { maskLongDigits } from "./mask";
import { parseReading, type Reading } from "./reading";
import { extractJsonSchema, limitsConfig, loadPrompt, modelConfig } from "./settings";

type StreamParams = Anthropic.Beta.Messages.MessageCreateParamsStreaming;
type Message = Anthropic.Beta.Messages.BetaMessage;
type Effort = NonNullable<NonNullable<StreamParams["output_config"]>["effort"]>;

/** The part of the SDK client this module uses; tests pass a fake. */
export type ReaderClient = {
  beta: { messages: { stream(params: Omit<StreamParams, "stream">): { finalMessage(): Promise<Message> } } };
};

export type ReadContext = { db: Db; client: ReaderClient | null; ipHash: string | null; now: Date; build?: boolean };

export type ReadFailure = Blocked | "no_key" | "refusal" | "truncated" | "invalid" | "api";
export type ReadResult =
  | { ok: true; reading: Reading; cached: boolean; model: string; servedBy: string; usd: number; ms: number; stopReason: string | null }
  | { ok: false; reason: ReadFailure; detail?: string };

const day = 86_400_000;

/** Real client with the configured timeout and retry count; null when no key is set (AI shows as unavailable). */
export function defaultClient(): ReaderClient | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  return new Anthropic({ timeout: modelConfig.timeoutMs, maxRetries: modelConfig.retries });
}

export function cacheKey(fileHash: string, model = modelConfig.model): string {
  const promptHash = sha256(loadPrompt("extract") + JSON.stringify(extractJsonSchema));
  return sha256([fileHash, model, modelConfig.promptVersion, promptHash].join("|"));
}

export function buildRequest(input: Prepared): Omit<StreamParams, "stream"> {
  return {
    model: modelConfig.model,
    max_tokens: modelConfig.maxTokens,
    betas: [modelConfig.fallback.beta],
    fallbacks: modelConfig.fallback.fallbacks as StreamParams["fallbacks"],
    thinking: { type: "adaptive" },
    output_config: {
      effort: modelConfig.tasks.extract.effort as Effort,
      format: { type: "json_schema", schema: extractJsonSchema },
    },
    system: loadPrompt("extract"),
    messages: [{ role: "user", content: [input.block, { type: "text", text: "Read this quote." }] }],
  };
}

/** Token use per model: a fallback-served turn bills each attempt at its own model's price. */
export function usesOf(message: Message, requestModel: string): TokenUse[] {
  const iterations = message.usage.iterations ?? [];
  if (iterations.length === 0) return [{ ...message.usage, model: requestModel }];
  return iterations.map((it) => ({
    model: "model" in it && typeof it.model === "string" ? it.model : requestModel,
    input_tokens: it.input_tokens,
    output_tokens: it.output_tokens,
    cache_read_input_tokens: it.cache_read_input_tokens,
    cache_creation_input_tokens: it.cache_creation_input_tokens,
  }));
}

function servedBy(message: Message): string {
  const fallback = (message.usage.iterations ?? []).find((it) => it.type === "fallback_message");
  return fallback && "model" in fallback ? String(fallback.model) : message.model;
}

function masked(reading: Reading): Reading {
  const n = limitsConfig.maskDigitsAtLeast;
  return {
    ...reading,
    items: reading.items.map((item) => ({
      ...item,
      description: maskLongDigits(item.description, n),
      source_text: maskLongDigits(item.source_text, n),
    })),
    unreadable: reading.unreadable.map((note) => maskLongDigits(note, n)),
  };
}

function fromCache(db: Db, key: string, now: Date): Reading | null {
  const oldest = new Date(now.getTime() - limitsConfig.retentionDays.extractCache * day).toISOString();
  db.prepare("DELETE FROM read_cache WHERE created_at < ?").run(oldest);
  const row = db.prepare("SELECT reading FROM read_cache WHERE key = ?").get(key) as { reading: string } | undefined;
  return row ? parseReading(row.reading) : null;
}

export async function readQuote(input: Prepared, ctx: ReadContext): Promise<ReadResult> {
  const started = Date.now();
  const model = modelConfig.model;
  const key = cacheKey(input.hash, model);
  const hit = fromCache(ctx.db, key, ctx.now);
  if (hit) return { ok: true, reading: hit, cached: true, model, servedBy: model, usd: 0, ms: Date.now() - started, stopReason: null };

  if (!ctx.client) return { ok: false, reason: "no_key" };
  const allowance = checkAllowance(ctx.db, { task: "extract", ipHash: ctx.ipHash, now: ctx.now, build: ctx.build });
  if (!allowance.ok) return { ok: false, reason: allowance.reason };
  if (ctx.ipHash) countIp(ctx.db, ctx.ipHash, "extract", ctx.now);

  let message: Message;
  try {
    message = await ctx.client.beta.messages.stream(buildRequest(input)).finalMessage();
  } catch (error) {
    const detail = error instanceof Anthropic.APIError ? `${error.status ?? "network"} ${error.name}` : "request failed";
    return { ok: false, reason: "api", detail };
  }

  const usd = recordUsage(ctx.db, {
    task: "extract",
    model,
    servedBy: servedBy(message),
    uses: usesOf(message, model),
    now: ctx.now,
    build: ctx.build,
    stopReason: message.stop_reason,
  });
  // Always check why the model stopped before reading its content (ADR 0004, 0005).
  if (message.stop_reason === "refusal") return { ok: false, reason: "refusal", detail: message.stop_details?.category ?? undefined };
  if (message.stop_reason === "max_tokens") return { ok: false, reason: "truncated" };
  const text = message.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
  const parsed = parseReading(text);
  if (!parsed) return { ok: false, reason: "invalid" };

  const reading = masked(parsed);
  ctx.db
    .prepare("INSERT OR REPLACE INTO read_cache (key, reading, model, created_at) VALUES (?, ?, ?, ?)")
    .run(key, JSON.stringify(reading), model, ctx.now.toISOString());
  return { ok: true, reading, cached: false, model, servedBy: servedBy(message), usd, ms: Date.now() - started, stopReason: message.stop_reason };
}
