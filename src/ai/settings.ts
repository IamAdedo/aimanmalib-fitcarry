// Server only. Every AI setting comes from config/ and prompts/ (PRD 0.5.3): code reads, it does not store.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import model from "@config/model.json";
import limits from "@config/limits.json";
import extractSchema from "@config/extract-schema.json";

export type ModelConfig = typeof model;
export type LimitsConfig = typeof limits;
export type TokenPrice = { input: number; cacheWrite: number; cacheRead: number; output: number };

export const modelConfig = model;
export const limitsConfig = limits;
export const extractJsonSchema = extractSchema.schema as Record<string, unknown>;

const prompts = new Map<string, string>();

/** Reads prompts/<name>.md once per process. The file is traced into the standalone build (next.config.ts). */
export function loadPrompt(name: "extract" | "ask"): string {
  let text = prompts.get(name);
  if (text === undefined) {
    text = readFileSync(join(process.cwd(), "prompts", `${name}.md`), "utf8").trim();
    prompts.set(name, text);
  }
  return text;
}

/** Price row for a model id; unknown models (a fallback answer) use the most expensive row so caps stay safe. */
export function priceFor(modelId: string, prices: Record<string, unknown> = model.priceUsdPerMillionTokens): TokenPrice {
  const row = prices[modelId] ?? prices.unlisted;
  return row as TokenPrice;
}
