// One truth about the quote reader and the checks: no page, README or launch text still says the reader is off or that
// there are eight checks, the "checks" line on the landing page counts what the engine really runs, and the README's
// "Judges in 2 minutes" steps name the Ask chip and share button the site shows, in both languages.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import limits from "@config/limits.json";
import { loadCatalog } from "@/check/load-catalog";
import { toEngineInput } from "@/check/draft";
import { sampleDraft } from "@/check/samples";
import { runCheck } from "@/engine";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

const root = join(__dirname, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

/** Phrases from before the reader went live and from when the engine ran eight checks. */
const stale = [
  /not switched on/i,
  /has not read these/i,
  /not on the live site yet/i,
  /eight checks/i,
  /belum dihidupkan/i,
  /belum membaca sebut harga/i,
  /belum di laman sebenar/i,
  /lapan semakan/i,
];

const publicText = [
  "README.md",
  "README.ms.md",
  ...readdirSync(join(root, "messages")).map((f) => `messages/${f}`),
  ...readdirSync(join(root, "docs/launch")).map((f) => `docs/launch/${f}`),
];

/** The numbered steps under a README heading, up to the next heading. */
function steps(readme: string, heading: string): string[] {
  const start = readme.indexOf(`## ${heading}\n`);
  expect(start).toBeGreaterThanOrEqual(0);
  const body = readme.slice(start).split("\n## ")[0] ?? "";
  return body.split("\n").filter((line) => /^\d+\. /.test(line));
}

describe("one truth about the reader and the checks", () => {
  it.each(publicText)("%s has no stale line", (path) => {
    const text = read(path);
    for (const phrase of stale) expect(text, `${path}: ${phrase}`).not.toMatch(phrase);
  });

  it("counts the checks the engine runs on the landing page", () => {
    const catalog = loadCatalog();
    const checks = Object.keys(runCheck(toEngineInput(sampleDraft(catalog.samples[0]!), catalog)).checks).length;
    expect(en.landing.gets.checks.title).toBe(`Up to ${checks} checks with their sums`);
    expect(ms.landing.gets.checks.title).toBe(`Sehingga ${checks} semakan bersama kiraannya`);
  });
});

describe("Judges in 2 minutes", () => {
  const cases = [
    { file: "README.md", heading: "Judges in 2 minutes", m: en, quote: (s: string) => `"${s}"`, days: "days", unsure: "If it is unsure of a line" },
    { file: "README.ms.md", heading: "Juri dalam 2 minit", m: ms, quote: (s: string) => `«${s}»`, days: "hari", unsure: "Jika ia tidak pasti tentang satu baris" },
  ];

  it.each(cases)("$file has seven steps, with the Ask chip, the share button and the comparison link the site shows", ({ file, heading, m, quote, days }) => {
    const list = steps(read(file), heading);
    expect(list).toHaveLength(7);
    expect(list[6]).toContain(quote(m.compare.samplesLink));
    expect(list[4]).toContain(quote(m.ask.title));
    expect(list[4]).toContain(quote(m.ask.chips.ac));
    expect(list[5]).toContain(quote(m.share.make));
    expect(list[5]).toContain(`${limits.retentionDays.share} ${days}`);
  });

  // The sample reading can come back with every line sure, so step 2 may not promise a "Check this" line.
  it.each(cases)("$file step 2 marks a line \"Check this\" only when the reader is unsure", ({ file, heading, m, quote, unsure }) => {
    const step = steps(read(file), heading)[1] ?? "";
    expect(step).toContain(unsure);
    expect(step).toContain(quote(m.check.reader.checkThis));
    expect(step).toContain(quote(m.check.reader.confirm));
  });
});
