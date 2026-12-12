// Browser side of "Read my quote": sends one photo, PDF or pasted text to /api/extract and sorts the answer into what the
// buyer is told. Size limits are checked here first (config/limits.json) so a large photo is not uploaded only to be refused.
import limits from "@config/limits.json";
import type { Reading } from "@/ai/reading";

/** What the buyer is told when reading fails; each has a message under check.reader.error.<problem>. */
export type ReadProblem = "empty" | "type" | "size" | "unreadable" | "limit" | "resting" | "api" | "network";

export type ReadOutcome = { ok: true; reading: Reading } | { ok: false; problem: ReadProblem };

const PROBLEM: Record<string, ReadProblem> = {
  empty: "empty",
  type: "type",
  too_big: "size",
  pages: "size",
  text_long: "size",
  unreadable: "unreadable",
  refusal: "unreadable",
  truncated: "unreadable",
  invalid: "unreadable",
  ip: "limit",
  daily: "limit",
  total: "resting",
  build: "resting",
  ended: "resting",
  off: "resting",
  no_key: "resting",
  api: "api",
};

export const readerLimits = {
  maxMb: Math.floor(limits.upload.maxBytes / (1024 * 1024)),
  maxPages: limits.upload.maxPdfPages,
  maxChars: limits.upload.maxTextChars,
};

/** Accepted file types for the file pickers: the server checks the real type from the bytes again. */
export const acceptTypes = ["application/pdf", ...limits.upload.imageTypes].join(",");

export function problemFor(reason: unknown): ReadProblem {
  return typeof reason === "string" && Object.hasOwn(PROBLEM, reason) ? (PROBLEM[reason] as ReadProblem) : "api";
}

/** Checks a quote before upload; null when it may be sent. */
export function precheck(input: File | string): ReadProblem | null {
  if (typeof input === "string") {
    const text = input.trim();
    if (!text) return "empty";
    return text.length > limits.upload.maxTextChars ? "size" : null;
  }
  if (input.size === 0) return "empty";
  return input.size > limits.upload.maxBytes ? "size" : null;
}

export async function readQuoteFrom(input: File | string, endpoint = "/api/extract"): Promise<ReadOutcome> {
  const early = precheck(input);
  if (early) return { ok: false, problem: early };
  const form = new FormData();
  if (typeof input === "string") form.set("text", input.trim());
  else form.set("file", input);
  let response: Response;
  try {
    response = await fetch(endpoint, { method: "POST", body: form });
  } catch {
    return { ok: false, problem: "network" };
  }
  type Body = { ok?: boolean; reason?: unknown; reading?: Reading };
  const body = (await response.json().catch(() => null)) as Body | null;
  if (response.ok && body?.ok && body.reading) return { ok: true, reading: body.reading };
  return { ok: false, problem: problemFor(body?.reason) };
}
