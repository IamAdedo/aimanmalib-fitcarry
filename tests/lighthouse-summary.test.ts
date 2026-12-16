import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The Lighthouse summary keeps a top-level `categories` block in the report shape,
// set to the worst page median per category, so readers that expect a Lighthouse
// report (categories.<id>.score) see the conservative figure, not the best page.
const dir = join(__dirname, "..", "docs", "eval");
const files = readdirSync(dir).filter((f) => /^lighthouse-.+\.json$/.test(f));
const ids: Record<string, string> = {
  performance: "performance",
  accessibility: "accessibility",
  "best-practices": "bestPractices",
  seo: "seo",
};

type Summary = {
  categories?: Record<string, { score: number }>;
  pages: Record<string, { median: Record<string, number> }>;
};

describe("Lighthouse summaries", () => {
  it("exist", () => expect(files.length).toBeGreaterThan(0));
  for (const f of files) {
    it(`${f} has categories equal to the worst page median`, () => {
      const d = JSON.parse(readFileSync(join(dir, f), "utf8")) as Summary;
      expect(d.categories).toBeDefined();
      for (const [id, field] of Object.entries(ids)) {
        const worst = Math.min(...Object.values(d.pages).map((p) => p.median[field] ?? Number.NaN));
        expect(d.categories?.[id]?.score).toBe(worst);
      }
    });
  }
});
