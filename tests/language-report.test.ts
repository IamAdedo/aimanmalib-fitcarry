// The dated second-reading reports (docs/eval/languages-<date>.md) against the catalogs: every language was read,
// each row of "What we changed" is the catalog's text today, and the changed and left counts add up to the findings.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { languageConfig } from "../eval/languages/review";

const root = join(__dirname, "..");
const dir = join(root, languageConfig.reportDir);
const reports = readdirSync(dir)
  .filter((f) => f.startsWith(`${languageConfig.reportPrefix}-`) && f.endsWith(".md"))
  .map((f) => ({ file: f, text: readFileSync(join(dir, f), "utf8") }))
  .filter((r) => r.text.includes("## What we changed and what we left"));

function lookup(tree: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => (node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined), tree);
}

function localeOf(language: string): string {
  const hit = Object.entries(languageConfig.languages).find(([, l]) => l.name === language || l.name.startsWith(`${language} `));
  if (!hit) throw new Error(`no locale for ${language}`);
  return hit[0];
}

describe("language second-reading reports", () => {
  it("has a report with the hand review written in", () => {
    expect(reports.length).toBeGreaterThan(0);
  });

  for (const { file, text } of reports) {
    const [findingsPart, reviewPart] = text.split("## What we changed and what we left");

    it(`${file}: every configured language was read`, () => {
      expect(findingsPart).not.toMatch(/: not read/);
      for (const locale of languageConfig.locales) expect(findingsPart).toContain(`(\`${locale}\`)`);
    });

    it(`${file}: each changed row is the catalog's text today and differs from what it was`, () => {
      const rows = reviewPart!.split("\n").filter((l) => /^\| [^-|]/.test(l) && !l.startsWith("| Language"));
      expect(rows.length).toBe(Number(/Changed: (\d+) of/.exec(reviewPart!)?.[1]));
      for (const row of rows) {
        const [language, key, now, was] = row.split("|").slice(1, 5).map((c) => c.trim());
        const catalog = JSON.parse(readFileSync(join(root, "messages", `${localeOf(language!)}.json`), "utf8"));
        expect(lookup(catalog, key!.replace(/`/g, ""))).toBe(now);
        expect(was).not.toBe(now);
      }
    });

    it(`${file}: changed plus left equals the findings kept by the script`, () => {
      const flagged = [...findingsPart!.matchAll(/Flagged and kept: (\d+)/g)].reduce((s, m) => s + Number(m[1]), 0);
      expect(Number(/Changed: \d+ of (\d+) findings/.exec(reviewPart!)?.[1])).toBe(flagged);
      const changed = Number(/Changed: (\d+) of/.exec(reviewPart!)?.[1]);
      const left = Number(/Left: (\d+) findings/.exec(reviewPart!)?.[1]);
      const reasons = [...reviewPart!.matchAll(/^- [^(\n]+\((\d+)\):/gm)].reduce((s, m) => s + Number(m[1]), 0);
      expect(changed + left).toBe(flagged);
      expect(reasons).toBe(left);
    });
  }
});
