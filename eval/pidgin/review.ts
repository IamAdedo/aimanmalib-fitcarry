// Second reading of the Pidgin strings (ADR 0023, 0032): the model reads messages/pcm.json beside messages/en.json with
// reviewer instructions and lists strings that are wrong in meaning, unnatural, misspelt or rude.
//   npx tsx --env-file=.env eval/pidgin/review.ts
// Spend is logged as build use and capped by costUsd.build (config/limits.json). The report goes to
// docs/eval/<reportPrefix>-<date>.md. Tests call runReview with a fake client.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type Anthropic from "@anthropic-ai/sdk";
import evalConfig from "../../config/eval.json";
import { appDb, type Db } from "../../src/ai/db";
import { defaultClient, usesOf, type ReaderClient } from "../../src/ai/extract";
import { checkAllowance, recordUsage } from "../../src/ai/limits";
import { modelConfig } from "../../src/ai/settings";

type StreamParams = Anthropic.Beta.Messages.MessageCreateParamsStreaming;
type Effort = NonNullable<NonNullable<StreamParams["output_config"]>["effort"]>;

export const reviewConfig = evalConfig.pidginReview;
export type Pair = { key: string; en: string; pcm: string };
export type Finding = { key: string; problem: string; current: string; suggestion: string; why: string };
export type Kept = Finding & { fixed: string };
export type Review = { findings: Finding[]; summary: string };
export type ReviewRun =
  | { ok: true; pairs: number; summary: string; findings: Kept[]; dropped: Finding[]; servedBy: string; stopReason: string | null; usd: number }
  | { ok: false; reason: string };

type Tree = { [k: string]: string | Tree };

/** Flattens a message catalog to dotted keys. */
export function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out.set(key, v);
    else for (const [kk, vv] of flatten(v, key)) out.set(kk, vv);
  }
  return out;
}

/** Every Pidgin string with its English source, in catalog order. */
export function pairs(en: Tree, pcm: Tree): Pair[] {
  const english = flatten(en);
  return [...flatten(pcm)].filter(([key]) => english.has(key)).map(([key, text]) => ({ key, en: english.get(key)!, pcm: text }));
}

export function schema(problems: string[] = reviewConfig.problems) {
  const finding = {
    type: "object",
    additionalProperties: false,
    required: ["key", "problem", "current", "suggestion", "why"],
    properties: {
      key: { type: "string" },
      problem: { type: "string", enum: problems },
      current: { type: "string" },
      suggestion: { type: "string" },
      why: { type: "string" },
    },
  };
  return {
    type: "object",
    additionalProperties: false,
    required: ["findings", "summary"],
    properties: { findings: { type: "array", items: finding }, summary: { type: "string" } },
  };
}

export function buildRequest(list: Pair[], system: string): Omit<StreamParams, "stream"> {
  return {
    model: modelConfig.model,
    max_tokens: modelConfig.maxTokens,
    betas: [modelConfig.fallback.beta],
    fallbacks: modelConfig.fallback.fallbacks as StreamParams["fallbacks"],
    thinking: { type: "adaptive" },
    output_config: { effort: reviewConfig.effort as Effort, format: { type: "json_schema", schema: schema() } },
    system,
    messages: [{ role: "user", content: JSON.stringify(list, null, 1) }],
  };
}

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

/**
 * The full corrected string for a finding, or null when it cannot be used: the key was not sent, the quoted text is not in
 * the Pidgin string (the reviewer may quote one sentence of two), or the swap changes a {placeholder}.
 */
export function fixedText(finding: Finding, list: Pair[]): string | null {
  const pair = list.find((p) => p.key === finding.key);
  if (!pair || !finding.current || !pair.pcm.includes(finding.current)) return null;
  const out = pair.pcm.replace(finding.current, () => finding.suggestion);
  return holes(out) === holes(pair.en) ? out : null;
}

export async function runReview(opts: { root: string; client: ReaderClient | null; db: Db; now: Date }): Promise<ReviewRun> {
  if (!opts.client) return { ok: false, reason: "no_key" };
  const allowed = checkAllowance(opts.db, { task: "extract", ipHash: null, now: opts.now, build: true });
  if (!allowed.ok) return { ok: false, reason: allowed.reason };
  const read = (f: string) => JSON.parse(readFileSync(join(opts.root, f), "utf8")) as Tree;
  const list = pairs(read("messages/en.json"), read("messages/pcm.json"));
  const system = readFileSync(join(opts.root, "prompts", "pidgin-review.md"), "utf8").trim();
  const message = await opts.client.beta.messages.stream(buildRequest(list, system)).finalMessage();
  const fallback = (message.usage.iterations ?? []).find((it) => it.type === "fallback_message");
  const servedBy = fallback && "model" in fallback ? String(fallback.model) : message.model;
  const usd = recordUsage(opts.db, {
    task: "extract",
    model: modelConfig.model,
    servedBy,
    uses: usesOf(message, modelConfig.model),
    now: opts.now,
    build: true,
    stopReason: message.stop_reason,
  });
  if (message.stop_reason !== "end_turn") return { ok: false, reason: `stop ${message.stop_reason}` };
  const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  let review: Review;
  try {
    review = JSON.parse(text) as Review;
  } catch {
    return { ok: false, reason: "invalid" };
  }
  const findings: Kept[] = [];
  const dropped: Finding[] = [];
  for (const f of review.findings) {
    const fixed = fixedText(f, list);
    if (fixed === null) dropped.push(f);
    else findings.push({ ...f, fixed });
  }
  return { ok: true, pairs: list.length, summary: review.summary, findings, dropped, servedBy, stopReason: message.stop_reason, usd };
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

export function report(run: Extract<ReviewRun, { ok: true }>, now: Date): string {
  const rows = run.findings.map(
    (f) => `| \`${f.key}\` | ${f.problem} | ${cell(f.current)} | ${cell(f.suggestion)} | ${cell(f.why)} |`,
  );
  return [
    `# Pidgin second reading, ${now.toISOString().slice(0, 10)}`,
    "",
    `\`npx tsx --env-file=.env eval/pidgin/review.ts\` at ${now.toISOString().slice(0, 16).replace("T", " ")} UTC. The model`,
    `(${modelConfig.model}, served by ${run.servedBy}, effort ${reviewConfig.effort}) read ${run.pairs} Pidgin strings from`,
    "`messages/pcm.json` beside their English source with the reviewer instructions in `prompts/pidgin-review.md`. It did",
    `not write these strings. Stop reason ${run.stopReason}; cost $${run.usd.toFixed(4)} (token use × config/model.json prices).`,
    "",
    "## How the strings read",
    "",
    run.summary,
    "",
    `## Strings it flagged (${run.findings.length})`,
    "",
    ...(rows.length
      ? ["| Key | Problem | Now | Suggested | Why |", "| --- | --- | --- | --- | --- |", ...rows]
      : ["None."]),
    "",
    run.dropped.length
      ? `Dropped ${run.dropped.length} finding(s) whose key was not sent, whose quoted text is not in the string, or whose suggestion changed a {placeholder}.`
      : "No finding was dropped.",
    "",
  ].join("\n");
}

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const now = new Date();
  const run = await runReview({ root, client: defaultClient(), db: appDb(), now });
  if (!run.ok) {
    console.error(`nothing reviewed: ${run.reason}`);
    process.exit(2);
  }
  const file = join(root, reviewConfig.reportDir, `${reviewConfig.reportPrefix}-${now.toISOString().slice(0, 10)}.md`);
  writeFileSync(file, report(run, now));
  writeFileSync(join(root, "state", "pidgin-review.json"), JSON.stringify(run, null, 2));
  console.log(`${run.findings.length} flagged of ${run.pairs}, $${run.usd.toFixed(4)} -> ${file}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
