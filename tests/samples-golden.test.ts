// The one-tap samples A, B and C are the same quotes as the golden cases a, b and c that the extraction eval reads
// (docs/eval/extract-*.md). If a sample changes without its golden case (or the other way round), the eval no longer
// shows that the reader gets the samples right, so this test fails (ADR 0029).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractEval, loadSources, resolveCases } from "../eval/extract/golden";

const root = join(__dirname, "..");
const cases = resolveCases(loadSources(root));
const core = extractEval.coreCategories as string[];

type SampleItem = { category: string; qty: number; unitPrice: number | null };
type Sample = { quoteTotal: number; items: SampleItem[] };

const sampleIds = ["a", "b", "c"];

describe("samples match the golden quotes the reader is scored on", () => {
  for (const id of sampleIds) {
    it(`sample ${id}`, () => {
      const sample = JSON.parse(readFileSync(join(root, "data", "samples", `${id}.json`), "utf8")) as Sample;
      const golden = cases.find((c) => c.id === id);
      expect(golden, `golden case ${id}`).toBeDefined();
      const truth = golden!.truth;

      expect(sample.quoteTotal).toBe(truth.quote_total);

      for (const category of core) {
        const s = sample.items.filter((i) => i.category === category).map((i) => [i.qty, i.unitPrice]);
        const t = truth.items.filter((i) => i.category === category).map((i) => [i.quantity, i.unit_price]);
        expect(s, `${id} ${category}`).toEqual(t);
      }

      const sampleSum = sample.items.reduce((sum, i) => sum + i.qty * (i.unitPrice ?? 0), 0);
      const truthSum = truth.items.reduce((sum, i) => sum + (i.line_total ?? (i.unit_price ?? 0) * (i.quantity ?? 1)), 0);
      expect(sampleSum).toBe(truthSum);
    });
  }
});
