// Freezes Ask FitCarry answers taken from the live site (POST /api/ask) beside the engine figures they could use: the
// case block the model saw, and the output of every tool for that case. tests/ask-live.test.ts then checks each number
// in each answer against this frozen record, so the record stays true even if prices in data/ change later.
//   npx tsx eval/ask/record-live.ts <date> <name>:<request.json>:<response.json>:<usd> …
// request.json = the body the page sent ({ question, draft }); response.json = what /api/ask returned; usd = the cost of
// that question's rounds in the site's usage table.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHECK_IDS, runTool } from "../../src/ai/ask-tools";
import { stateBlock } from "../../src/ai/ask";
import type { Draft } from "../../src/check/draft";
import { loadCatalog } from "../../src/check/load-catalog";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const [date, ...specs] = process.argv.slice(2);
if (!date || !specs.length)
  throw new Error(
    "usage: record-live.ts <date> <name>:<request>:<response>:<usd> …",
  );

const catalog = loadCatalog();
const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));

const questions = specs.map((spec) => {
  const [name, requestFile, responseFile, usd] = spec.split(":");
  if (!name || !requestFile || !responseFile || !usd)
    throw new Error(`bad spec: ${spec}`);
  const request = read(requestFile) as { question: string; draft: Draft };
  const response = read(responseFile) as {
    ok: boolean;
    answer: string;
    guarded: boolean;
    change: unknown;
  };
  const ctx = { draft: request.draft, catalog, locale: "en" as const };
  const change = response.change as {
    addLoads?: { applianceId: string; qty: number }[];
  } | null;
  const tools: Record<string, unknown> = {
    suggest_fix: runTool("suggest_fix", {}, ctx).output,
  };
  for (const id of CHECK_IDS)
    tools[`explain_rule:${id}`] = runTool(
      "explain_rule",
      { rule_id: id },
      ctx,
    ).output;
  if (change?.addLoads?.length) {
    tools.run_check = runTool(
      "run_check",
      {
        add_loads: change.addLoads.map((l) => ({
          appliance_id: l.applianceId,
          qty: l.qty,
        })),
        remove_loads: [],
        set_night_hours: null,
        set_grid: null,
        change_items: [],
      },
      ctx,
    ).output;
  }
  return {
    name,
    question: request.question,
    sampleId: (request.draft as { sampleId?: string }).sampleId ?? null,
    answer: response.answer,
    guarded: response.guarded,
    change: response.change,
    usd: Number(usd),
    state: stateBlock(request.draft, catalog),
    tools,
  };
});

const out = join(root, "eval", "ask", `live-${date}.json`);
writeFileSync(
  out,
  `${JSON.stringify({ site: "https://fitcarry.sasateguh.com", date, questions }, null, 2)}\n`,
);
console.log(`wrote ${out}: ${questions.length} questions`);
