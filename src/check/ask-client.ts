// Browser side of Ask FitCarry: sends the question and the tab's answers to /api/ask and sorts the reply into what the
// buyer is told. The question length limit comes from config/limits.json and is checked here first.
import limits from "@config/limits.json";
import type { AskChange } from "./change";
import type { Draft } from "./draft";

/** What the buyer is told when asking fails; each has a message under ask.error.<problem>. */
export type AskProblem = "empty" | "long" | "limit" | "resting" | "unclear" | "api" | "network";
export type AskOutcome = { ok: true; answer: string; change: AskChange | null } | { ok: false; problem: AskProblem };

export const maxQuestionChars = limits.ask.maxQuestionChars;

const PROBLEM: Record<string, AskProblem> = {
  empty: "empty",
  invalid: "api",
  question_long: "long",
  too_big: "long",
  ip: "limit",
  daily: "limit",
  total: "resting",
  build: "resting",
  ended: "resting",
  off: "resting",
  no_key: "resting",
  refusal: "unclear",
  truncated: "unclear",
  api: "api",
};

export function askProblemFor(reason: unknown): AskProblem {
  return typeof reason === "string" && Object.hasOwn(PROBLEM, reason) ? (PROBLEM[reason] as AskProblem) : "api";
}

export async function askFitCarry(question: string, draft: Draft, endpoint = "/api/ask"): Promise<AskOutcome> {
  const q = question.trim();
  if (!q) return { ok: false, problem: "empty" };
  if (q.length > maxQuestionChars) return { ok: false, problem: "long" };
  let response: Response;
  try {
    response = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, draft }) });
  } catch {
    return { ok: false, problem: "network" };
  }
  type Body = { ok?: boolean; reason?: unknown; answer?: unknown; change?: AskChange | null };
  const body = (await response.json().catch(() => null)) as Body | null;
  if (response.ok && body?.ok && typeof body.answer === "string") return { ok: true, answer: body.answer, change: body.change ?? null };
  return { ok: false, problem: askProblemFor(body?.reason) };
}
