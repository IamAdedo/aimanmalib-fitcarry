// Ask FitCarry in Pidgin on the live site (ADR 0058, docs/eval/ask-live-pcm-2026-12-17.md): the three Pidgin chips on
// sample A, frozen in eval/ask/live-2026-12-17-pcm.json beside the engine figures for the same case. The golden cases:
// no answer replaced by the template, every number from the engine, written in Pidgin, the verdict kept.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectNumbers, numbersAreGrounded } from "@/ai/guard";
import pcm from "../messages/pcm.json";

type Question = {
  name: string;
  question: string;
  sampleId: string | null;
  answer: string;
  guarded: boolean;
  usd: number;
  state: unknown;
  tools: Record<string, unknown>;
};
const root = join(__dirname, "..");
const record = JSON.parse(readFileSync(join(root, "eval/ask/live-2026-12-17-pcm.json"), "utf8")) as {
  locale: string;
  questions: Question[];
};
const report = readFileSync(join(root, "docs/eval/ask-live-pcm-2026-12-17.md"), "utf8");
const sources = (q: Question) => collectNumbers([q.state, q.question, q.tools]);
const words = (s: string) => s.trim().split(/\s+/).length;
// Pidgin function words from the spelling the prompt asks for (prompts/ask.md); English answers use none of them.
const PIDGIN = /\b(di|dey|wey|fit|na|wetin|dem|dat|go)\b/gi;
const pidginWords = (s: string) => new Set((s.match(PIDGIN) ?? []).map((w) => w.toLowerCase())).size;

describe("Ask FitCarry answers in Pidgin on the live site", () => {
  it("records the three Pidgin chips on sample A, none replaced by the fallback template", () => {
    expect(record.locale).toBe("pcm");
    expect(record.questions.map((q) => q.name)).toEqual(["ac", "battery", "panels"]);
    expect(record.questions.map((q) => q.question)).toEqual([pcm.ask.chips.ac, pcm.ask.chips.battery, pcm.ask.chips.panels]);
    for (const q of record.questions) {
      expect(q.sampleId).toBe("a");
      expect(q.guarded).toBe(false);
      expect(q.usd).toBeGreaterThan(0);
    }
  });

  it("uses only numbers the engine gave for that case, and would flag a made-up one", () => {
    for (const q of record.questions) {
      expect(numbersAreGrounded(q.answer, sources(q)), q.name).toBe(true);
      expect(numbersAreGrounded(`${q.answer} E go cost ₦9,876,543.`, sources(q)), q.name).toBe(false);
    }
  });

  it("is written in Pidgin, not English", () => {
    for (const q of record.questions) expect(pidginWords(q.answer), q.name).toBeGreaterThanOrEqual(4);
    expect(pidginWords("The engine still says don't pay yet. Adding a 1 HP AC makes things worse.")).toBeLessThan(4);
  });

  it("keeps the verdict: the engine says don't pay yet and no answer says go ahead", () => {
    const [ac, , panels] = record.questions as [Question, Question, Question];
    const run = ac.tools.run_check as { before: { verdict: string }; after: { verdict: string } };
    expect([run.before.verdict, run.after.verdict]).toEqual(["dont_pay_yet", "dont_pay_yet"]);
    expect(ac.answer).toMatch(/don't pay yet/i);
    expect(panels.answer).toMatch(/no pay yet/i);
    for (const q of record.questions) expect(q.answer, q.name).not.toMatch(/(you fit|go ahead and|e good to) pay\b/i);
  });

  it("names the engine figures the answers are built on", () => {
    const [ac, battery, panels] = record.questions as [Question, Question, Question];
    expect(ac.answer).toMatch(/1,610W.*4,000W.*7\.36 kWh.*2\.16 kWh.*3\.15 kWh.*15\.88 kWh/s);
    expect(battery.answer).toMatch(/2\.16 kWh.*5\.04 kWh.*₦2,280,000/s);
    expect(panels.answer).toMatch(/July.*3\.82 hours.*3\.15 kWh.*10\.66 kWh.*₦600,000/s);
  });

  it("is quoted word for word in the report, with the same word counts and costs", () => {
    let total = 0;
    for (const q of record.questions) {
      expect(report).toContain(`> ${q.answer}`);
      expect(report).toContain(`| ${q.question} | ${words(q.answer)} | $${q.usd.toFixed(4)} |`);
      total += q.usd;
    }
    expect(report).toContain(`$${total.toFixed(4)} for the three`);
  });
});
