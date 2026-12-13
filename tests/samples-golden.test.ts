// The one-tap samples A, B and C are the same quotes as the golden cases a, b and c that the extraction eval reads
// (docs/eval/extract-*.md), and the model's one reading of each sample's document is kept next to the sample
// (data/samples/read-<id>.json, npm run eval:samples). If a sample changes without its golden case or its stored
// reading (or the other way round), the evidence that the reader gets the samples right no longer holds, so this test
// fails (ADR 0008, ADR 0029).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import checkConfig from "@config/check.json";
import { readingSchema } from "@/ai/reading";
import { docFileName, extractEval, loadSources, resolveCases } from "../eval/extract/golden";
import { docHash, readManifest } from "../eval/extract/manifest";
import { sampleReadingFile, type SampleReading } from "../eval/extract/read-samples";

const root = join(__dirname, "..");
const cases = resolveCases(loadSources(root));
const core = extractEval.coreCategories as string[];
const manifest = readManifest(root);

type SampleItem = { category: string; qty: number; unitPrice: number | null };
type Sample = { quoteTotal: number; items: SampleItem[] };
type Line = { category: string; quantity: number | null; unit_price: number | null; line_total?: number | null };

const sampleIds = checkConfig.samples;
const loadSample = (id: string) => JSON.parse(readFileSync(join(root, "data", "samples", `${id}.json`), "utf8")) as Sample;
const sampleCore = (s: Sample, category: string) => s.items.filter((i) => i.category === category).map((i) => [i.qty, i.unitPrice]);
const lineCore = (lines: Line[], category: string) => lines.filter((i) => i.category === category).map((i) => [i.quantity, i.unit_price]);

describe("samples match the golden quotes the reader is scored on", () => {
  for (const id of sampleIds) {
    it(`sample ${id}`, () => {
      const sample = loadSample(id);
      const golden = cases.find((c) => c.id === id);
      expect(golden, `golden case ${id}`).toBeDefined();
      const truth = golden!.truth;

      expect(sample.quoteTotal).toBe(truth.quote_total);
      for (const category of core) expect(sampleCore(sample, category), `${id} ${category}`).toEqual(lineCore(truth.items, category));

      const sampleSum = sample.items.reduce((sum, i) => sum + i.qty * (i.unitPrice ?? 0), 0);
      const truthSum = truth.items.reduce((sum, i) => sum + (i.line_total ?? (i.unit_price ?? 0) * (i.quantity ?? 1)), 0);
      expect(sampleSum).toBe(truthSum);
    });
  }
});

describe("the model's stored reading of each sample matches the sample", () => {
  for (const id of sampleIds) {
    it(`reading of sample ${id}`, () => {
      const record = JSON.parse(readFileSync(sampleReadingFile(root, id), "utf8")) as SampleReading;
      const sample = loadSample(id);

      expect(record.sample).toBe(id);
      expect(record.model).toMatch(/^claude-/);
      expect(record.servedBy).toMatch(/^claude-/);
      expect(record.stopReason).toBe("end_turn");
      expect(record.promptVersion).toMatch(/\S/);
      expect(Number.isNaN(Date.parse(record.readAt))).toBe(false);

      // The reading was taken from the document the eval scores today.
      const golden = cases.find((c) => c.id === id)!;
      expect(record.document).toBe(join(extractEval.docsDir, docFileName(golden)));
      expect(record.documentHash).toBe(docHash(root, golden));
      expect(manifest[id]?.doc, `manifest entry for ${id}`).toBe(record.documentHash);

      const reading = readingSchema.parse(record.reading);
      expect(reading.quote_total).toBe(sample.quoteTotal);
      for (const category of core) expect(lineCore(reading.items, category), `${id} ${category}`).toEqual(sampleCore(sample, category));
    });
  }
});
