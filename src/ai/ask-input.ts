// Server only. The answers the browser sends with a question to /api/ask, checked before the engine sees them.
// The browser keeps the form in the tab (ADR 0017); Ask receives a copy, uses it for one answer and stores nothing.
import { z } from "zod";
import type { Draft } from "@/check/draft";
import { draftSchema } from "@/check/draft-schema";
import { limitsConfig } from "./settings";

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
