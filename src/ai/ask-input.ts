// Server only. The answers the browser sends with a question to /api/ask, checked before the engine sees them.
// The browser keeps the form in the tab (ADR 0017); Ask receives a copy, uses it for one answer and stores nothing.
import { z } from "zod";
import type { Draft } from "@/check/draft";
import { limitsConfig } from "./settings";

const count = z.number().finite().min(0).max(10_000);
const num = z.number().finite().min(0).max(1e10).nullable().optional();

const itemSchema = z.object({
  key: z.string().max(80),
  category: z.enum(["inverter", "battery", "panel", "protection", "other"]),
  qty: count.nullable(),
  unitPrice: num.transform((v) => v ?? null),
  warrantyYears: num.transform((v) => v ?? null),
  kva: num,
  watts: num,
  systemVolts: num,
  mpptMaxPvWatts: num,
  volts: num,
  ah: num,
  chemistry: z.enum(["lifepo4", "lithium", "lead_acid", "tubular", "agm", "gel"]).nullable().optional(),
  kind: z.string().max(40).nullable().optional(),
  label: z.string().max(200).optional(),
});

const loadSchema = z.object({
  id: z.string().max(80),
  qty: count,
  dayHours: z.number().min(0).max(24),
  nightHours: z.number().min(0).max(24),
  other: z.object({ name: z.string().max(80), watts: z.number().min(0).max(100_000) }).optional(),
});

const draftSchema = z.object({
  version: z.literal(1),
  items: z.array(itemSchema).max(40),
  quoteTotal: z.number().finite().min(0).max(1e11).nullable(),
  loads: z.array(loadSchema).max(60),
  presetId: z.string().max(40).nullable(),
  cityId: z.string().max(40),
  nightHours: z.number().min(0).max(24),
  grid: z.enum(["almost_never", "some", "most_of_the_day"]),
  fuel: z.union([
    z.object({ mode: z.literal("spend"), weeklySpend: z.number().min(0).max(1e9).nullable() }),
    z.object({ mode: z.literal("generator"), generatorKva: z.number().min(0).max(1000).nullable(), hoursPerDay: z.number().min(0).max(24).nullable() }),
  ]),
});

const bodySchema = z.object({
  question: z.string().trim().min(1),
  draft: draftSchema,
});

export type AskInput = { question: string; draft: Draft };
export type AskInputProblem = "empty" | "question_long" | "invalid";

/** Parses the request body; the question length limit comes from config/limits.json. */
export function parseAskInput(value: unknown, maxChars = limitsConfig.ask.maxQuestionChars): { ok: true; input: AskInput } | { ok: false; reason: AskInputProblem } {
  const parsed = bodySchema.safeParse(value);
  if (!parsed.success) {
    const q = (value as { question?: unknown } | null)?.question;
    return { ok: false, reason: typeof q !== "string" || !q.trim() ? "empty" : "invalid" };
  }
  if (parsed.data.question.length > maxChars) return { ok: false, reason: "question_long" };
  // Labels and names are free text the buyer typed: they reach the model only inside the data block.
  return { ok: true, input: { question: parsed.data.question, draft: parsed.data.draft as Draft } };
}
