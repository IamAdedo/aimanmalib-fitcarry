// Ask FitCarry on the live site (docs/eval/ask-live-2026-12-14.md): the three answers the site gave are frozen in
// eval/ask/live-2026-12-14.json beside the engine figures for the same case (eval/ask/record-live.ts). Every number in
// each answer must be one of those figures, and the report must quote the record, not round it differently.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectNumbers, numbersAreGrounded } from "@/ai/guard";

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
const record = JSON.parse(
  readFileSync(join(root, "eval/ask/live-2026-12-14.json"), "utf8"),
) as { questions: Question[] };
const report = readFileSync(
  join(root, "docs/eval/ask-live-2026-12-14.md"),
  "utf8",
);
const sources = (q: Question) => collectNumbers([q.state, q.question, q.tools]);
const words = (s: string) => s.trim().split(/\s+/).length;

describe("Ask FitCarry answers from the live site", () => {
  it("records the three sample chips on sample A, none replaced by the fallback template", () => {
    expect(record.questions.map((q) => q.name)).toEqual([
      "ac",
      "battery",
      "panels",
    ]);
    for (const q of record.questions) {
      expect(q.sampleId).toBe("a");
      expect(q.guarded).toBe(false);
      expect(q.usd).toBeGreaterThan(0);
    }
  });

  it("uses only numbers the engine gave for that case", () => {
    for (const q of record.questions)
      expect(numbersAreGrounded(q.answer, sources(q)), q.name).toBe(true);
  });

  it("would flag a made-up figure in the same answer", () => {
    for (const q of record.questions) {
      expect(
        numbersAreGrounded(`${q.answer} It would cost ₦9,876,543.`, sources(q)),
        q.name,
      ).toBe(false);
    }
  });

  it("names the engine figures the answers are built on", () => {
    const [ac, battery, panels] = record.questions as [
      Question,
      Question,
      Question,
    ];
    const after = (
      ac.tools.run_check as {
        after: {
          checks: Record<
            "carry" | "nightBattery" | "panelsWorstMonth",
            { values: Record<string, number> }
          >;
        };
      }
    ).after;
    expect(after.checks.carry.values.peakWatts).toBe(1610);
    expect(after.checks.nightBattery.values.nightKwh).toBe(7.36);
    expect(after.checks.panelsWorstMonth.values.needKwh).toBe(15.88);
    expect(ac.answer).toMatch(
      /1610 W.*7\.36 kWh.*2\.16 kWh.*15\.88 kWh.*3\.15 kWh/s,
    );
    expect(battery.answer).toMatch(
      /2\.16 kWh.*5\.04 kWh.*5\.1 hours.*₦2,280,000/s,
    );
    expect(panels.answer).toMatch(
      /July.*3\.82 sun hours.*3\.15 kWh.*10\.66 kWh.*30%.*₦600,000/s,
    );
  });

  it("is quoted word for word in the report, with the same word counts and costs", () => {
    let total = 0;
    for (const q of record.questions) {
      expect(report).toContain(`> ${q.answer}`);
      expect(report).toContain(
        `| ${q.question} | ${words(q.answer)} | $${q.usd.toFixed(4)} |`,
      );
      total += q.usd;
    }
    expect(report).toContain(`$${total.toFixed(4)} for the three`);
  });
});
