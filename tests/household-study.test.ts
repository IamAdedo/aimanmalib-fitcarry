// The Maiduguri household survey under "Why it matters" and in both READMEs' problem sections: every figure, the place,
// the fieldwork months and the link come from data/household-study.json, and each place that quotes it also says whom it
// speaks for. Expected text is built from the data file, so swapping the study moves the test with it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import landing from "@config/landing.json";
import study from "@data/household-study.json";
import { loadCatalog, readIrradianceSource } from "@/check/load-catalog";
import { localeTag } from "@/config/site";
import { formatMessage } from "@/i18n/format";
import { landingFacts } from "@/landing/facts";
import { factParams, monthSpan } from "@/landing/view";

const root = join(__dirname, "..");
const facts = landingFacts(loadCatalog(), { cityId: landing.facts.city, generatorKva: landing.facts.generatorKva }, readIrradianceSource(landing.facts.city));

/** The paragraph under a README heading, up to the next heading. */
function section(file: string, heading: string): string {
  const text = readFileSync(join(root, file), "utf8");
  const start = text.indexOf(`## ${heading}\n`);
  expect(start, `${file} has ## ${heading}`).toBeGreaterThanOrEqual(0);
  const end = text.indexOf("\n## ", start + 3);
  return text.slice(start, end < 0 ? undefined : end);
}

describe("household study", () => {
  it("keeps the figures, sample and provenance the page needs", () => {
    expect(Number.isInteger(study.sample) && study.sample > 0).toBe(true);
    for (const pct of [study.capacityComplaintPercent, study.anyProblemPercent]) {
      expect(pct).toBeGreaterThan(0);
      expect(pct).toBeLessThanOrEqual(100);
    }
    expect(study.source).toMatch(/^https:\/\/doi\.org\/10\./);
    expect(study.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(study.published).toMatch(/^\d{4}-\d{2}$/);
    expect(study.fieldwork.from <= study.fieldwork.to).toBe(true);
    expect(study.sampling).toMatch(/snowball/);
    expect(study.readAs).toContain(String(study.capacityComplaintPercent));
    expect(study.readAs).toContain(String(study.sample));
  });

  it("hands the landing page the file's figures", () => {
    expect(facts.study).toMatchObject({
      sample: study.sample,
      place: study.place,
      capacityPercent: study.capacityComplaintPercent,
      anyProblemPercent: study.anyProblemPercent,
      source: study.source,
      year: Number(study.published.slice(0, 4)),
    });
  });

  it("writes a month span once per year", () => {
    expect(monthSpan("2022-06", "2022-07", "en-GB")).toBe("June–July 2022");
    expect(monthSpan("2022-12", "2023-01", "en-GB")).toBe("December 2022–January 2023");
    expect(monthSpan("2022-06", "2022-06", "en-GB")).toBe("June 2022");
  });

  it("says the figures, the place and whom they speak for in English and Malay", () => {
    for (const [locale, scope] of [["en", "not for all of Nigeria"], ["ms", "bukan seluruh Nigeria"]] as const) {
      const p = factParams(facts, locale).study;
      const row = ["value", "text", "source"].map((part) => formatMessage(locale, `landing.why.study.${part}`, p)).join(" ");
      expect(row).not.toMatch(/\{\w+\}/);
      for (const bit of [p.capacity, String(study.sample), p.anyProblem, study.place, p.fieldwork, p.authors, p.year]) expect(row).toContain(bit);
      expect(row).toContain(scope);
      for (const name of study.authors) expect(p.authors).toContain(name);
    }
  });

  it("quotes the same study in both READMEs' problem sections", () => {
    for (const [file, heading, locale, scope] of [
      ["README.md", "The problem", "en", "not for all of Nigeria"],
      ["README.ms.md", "Masalahnya", "ms", "bukan seluruh Nigeria"],
    ] as const) {
      const text = section(file, heading);
      const fieldwork = monthSpan(study.fieldwork.from, study.fieldwork.to, localeTag(locale));
      for (const bit of [`${study.capacityComplaintPercent}%`, `${study.anyProblemPercent}%`, String(study.sample), study.place, fieldwork, `(${study.source})`, scope])
        expect(text, `${file}: ${bit}`).toContain(bit);
    }
  });
});
