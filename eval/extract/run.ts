// Extraction eval (PRD 5.4, H2): reads every golden document with the quote reader and scores it against its truth.
//   npm run eval:extract -- [--note "what changed in this round"]
// Real runs need ANTHROPIC_API_KEY in the environment; spend is logged as build use and capped by costUsd.build
// (config/limits.json). The report goes to docs/eval/extract-<date>.md. Tests call runEval with a fake client.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { appDb, type Db } from "../../src/ai/db";
import { defaultClient, readQuote, type ReaderClient, type ReadResult } from "../../src/ai/extract";
import { prepareFile, prepareText } from "../../src/ai/input";
import { modelConfig } from "../../src/ai/settings";
import { docFileName, extractEval, loadSources, resolveCases, type GoldenCase } from "./golden";
import { scoreReading, totals, type CaseScore, type Totals } from "./score";

export type CaseRun = { id: string; title: string; file: string; result: ReadResult | { ok: false; reason: "prepare"; detail: string }; score: CaseScore };
export type EvalRun = { cases: CaseRun[]; totals: Totals; usd: number };

async function prepare(root: string, c: GoldenCase) {
  const file = join(root, extractEval.docsDir, docFileName(c));
  if (!existsSync(file)) return { ok: false as const, reason: "missing" };
  const bytes = readFileSync(file);
  return c.source.render.format === "text" ? prepareText(bytes.toString("utf8")) : prepareFile(new Uint8Array(bytes));
}

export async function runEval(opts: { root: string; client: ReaderClient | null; db: Db; now: Date }): Promise<EvalRun> {
  const runs: CaseRun[] = [];
  for (const c of resolveCases(loadSources(opts.root))) {
    const prepared = await prepare(opts.root, c);
    const result: CaseRun["result"] = prepared.ok
      ? await readQuote(prepared, { db: opts.db, client: opts.client, ipHash: null, now: opts.now, build: true })
      : { ok: false, reason: "prepare", detail: prepared.reason };
    runs.push({ id: c.id, title: c.title, file: docFileName(c), result, score: scoreReading(c.truth, result.ok ? result.reading : null) });
  }
  const usd = runs.reduce((sum, r) => sum + (r.result.ok ? r.result.usd : 0), 0);
  return { cases: runs, totals: totals(runs.map((r) => r.score)), usd };
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const show = (v: unknown) => (v === null ? "empty" : String(v));

export function report(run: EvalRun, opts: { now: Date; note?: string }): string {
  const rows = run.cases.map((c) => {
    const r = c.result;
    const how = r.ok ? `${r.servedBy}${r.cached ? " (cached)" : ""}, ${r.stopReason ?? "-"}, ${(r.ms / 1000).toFixed(1)} s, $${r.usd.toFixed(4)}` : `failed: ${r.reason}${r.detail ? ` (${r.detail})` : ""}`;
    const s = c.score;
    return `| ${c.id} | ${c.file} | ${s.fields.correct}/${s.fields.total} | ${s.core.correct}/${s.core.total} | ${s.guesses.length} | ${s.extraLines} | ${how} |`;
  });
  const misses = run.cases.flatMap((c) =>
    [...c.score.misses.map((m) => ({ ...m, kind: "wrong" })), ...c.score.guesses.map((m) => ({ ...m, kind: "guess" }))].map(
      (m) => `- ${c.id}, ${m.line === 0 ? "quote" : `line ${m.line}`}, ${m.field}: expected ${show(m.expected)}, read ${show(m.got)} (${m.kind})`,
    ),
  );
  const t = run.totals;
  return [
    `# Extraction eval, ${opts.now.toISOString().slice(0, 10)}`,
    "",
    `Model: ${modelConfig.model} (prompt version ${modelConfig.promptVersion}). Golden set: ${run.cases.length} made-up quotes in \`${extractEval.sourceDir}\`, drawn into \`${extractEval.docsDir}\`.`,
    opts.note ? `\nThis round: ${opts.note}` : "",
    "",
    `- Main fields right: **${pct(t.fields)}** (target ${pct(extractEval.targets.mainFields)})`,
    `- Inverter, battery and panel lines with the right category and quantity: **${pct(t.core)}** (target ${pct(extractEval.targets.coreCategoryAndQuantity)})`,
    `- Meets the target: ${t.meetsTarget ? "yes" : "no"}`,
    `- Cost of this run: $${run.usd.toFixed(4)} (from each response's token use × the prices in config/model.json)`,
    "",
    "| Case | Document | Main fields | Core lines | Guesses | Extra lines | Served by, stop, time, cost |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Every miss",
    "",
    ...(misses.length ? misses : ["None."]),
    "",
  ].join("\n");
}

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const noteAt = process.argv.indexOf("--note");
  const note = noteAt > 0 ? process.argv[noteAt + 1] : undefined;
  const client = defaultClient();
  if (!client) {
    console.error("ANTHROPIC_API_KEY is not set: nothing was read.");
    process.exit(2);
  }
  const now = new Date();
  const run = await runEval({ root, client, db: appDb(), now });
  const file = join(root, extractEval.reportDir, `extract-${now.toISOString().slice(0, 10)}.md`);
  writeFileSync(file, report(run, { now, note }));
  console.log(`${pct(run.totals.fields)} main fields, ${pct(run.totals.core)} core lines, $${run.usd.toFixed(4)} -> ${file}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
