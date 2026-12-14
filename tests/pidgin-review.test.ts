// Pidgin second reading (ADR 0032) with a fake model client: what is sent, which findings are kept, the report and the
// build-spend log. No API call is made.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { openDb } from "@/ai/db";
import type { ReaderClient } from "@/ai/extract";
import en from "@messages/en.json";
import pcm from "@messages/pcm.json";
import { fixedText, flatten, pairs, report, reviewConfig, runReview, schema, type Finding, type Review } from "../eval/pidgin/review";

const root = join(__dirname, "..");
const now = new Date("2026-12-14T10:00:00Z");

function fakeClient(answer: (sent: { key: string }[]) => Review) {
  const seen: { system: string; sent: { key: string }[]; effort?: string }[] = [];
  const client: ReaderClient = {
    beta: {
      messages: {
        stream(params) {
          const sent = JSON.parse(String(params.messages[0]!.content)) as { key: string }[];
          seen.push({ system: String(params.system), sent, effort: params.output_config?.effort ?? undefined });
          const message = {
            id: "msg_review",
            type: "message",
            role: "assistant",
            model: params.model,
            content: [{ type: "text", text: JSON.stringify(answer(sent)), citations: null }],
            stop_reason: "end_turn",
            stop_sequence: null,
            stop_details: null,
            usage: { input_tokens: 3000, output_tokens: 900, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, iterations: null },
          } as unknown as Anthropic.Beta.Messages.BetaMessage;
          return { finalMessage: async () => message };
        },
      },
    },
  };
  return { client, seen };
}

const list = pairs(en, pcm);

describe("pidgin review", () => {
  it("sends every Pidgin string with its English source, and only those", () => {
    expect(list.length).toBe(flatten(pcm).size);
    for (const p of list) {
      expect(p.pcm).toBe(flatten(pcm).get(p.key));
      expect(p.en).toBe(flatten(en).get(p.key));
    }
  });

  it("asks for the problem kinds in config", () => {
    const s = schema() as { properties: { findings: { items: { properties: { problem: { enum: string[] } } } } } };
    expect(s.properties.findings.items.properties.problem.enum).toEqual(reviewConfig.problems);
  });

  it("applies a finding inside the full string, and drops one it cannot place", () => {
    const two = list.find((p) => /\{\w+\}/.test(p.en) && /\?\s*$/.test(p.pcm) && p.pcm.includes(". "))!;
    const last = two.pcm.slice(two.pcm.indexOf(". ") + 2);
    const base: Finding = { key: two.key, problem: "unnatural", current: last, suggestion: "New question?", why: "x" };
    expect(fixedText(base, list)).toBe(two.pcm.replace(last, "New question?"));
    const first = two.pcm.slice(0, two.pcm.indexOf(". ") + 1);
    expect(fixedText({ ...base, current: first, suggestion: "No holes here." }, list)).toBeNull();
    expect(fixedText({ ...base, current: "not in the string" }, list)).toBeNull();
    expect(fixedText({ ...base, key: "no.such.key" }, list)).toBeNull();
  });

  it("logs the spend as build use and writes a report naming each kept finding", async () => {
    const db = openDb(":memory:");
    const target = list[0]!;
    const { client, seen } = fakeClient(() => ({
      findings: [
        { key: target.key, problem: "meaning", current: target.pcm, suggestion: "Better one", why: "Says something else." },
        { key: "made.up", problem: "spelling", current: "a", suggestion: "b", why: "c" },
      ],
      summary: "Reads well overall.",
    }));
    const run = await runReview({ root, client, db, now });
    expect(run.ok).toBe(true);
    if (!run.ok) return;
    expect(seen).toHaveLength(1);
    expect(seen[0]!.effort).toBe(reviewConfig.effort);
    expect(seen[0]!.system).toContain("You did not write them");
    expect(run.findings.map((f) => [f.key, f.fixed])).toEqual([[target.key, "Better one"]]);
    expect(run.dropped).toHaveLength(1);
    const row = db.prepare("SELECT build, usd FROM usage").get() as { build: number; usd: number };
    expect(row.build).toBe(1);
    expect(row.usd).toBeCloseTo(run.usd, 10);
    const md = report(run, now);
    expect(md).toContain("# Pidgin second reading, 2026-12-14");
    expect(md).toContain(`\`${target.key}\``);
    expect(md).toContain("Dropped 1 finding");
  });

  it("reads nothing without a key", async () => {
    expect(await runReview({ root, client: null, db: openDb(":memory:"), now })).toEqual({ ok: false, reason: "no_key" });
  });
});
