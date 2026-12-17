// Hausa, Yoruba and Igbo voice measurement (ADR 0051): the settings make sense, the words a clip would read come from
// keys each language already has, and the recorded run still matches them. A changed verdict, question or setting turns
// this red until eval/voice is run again and the report rewritten.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import site from "@config/site.json";
import { loadCatalog } from "@/check/load-catalog";
import type { Locale } from "@/config/site";
import { formatMessage } from "@/i18n/format";
import { voiceConfig, voiceText } from "../eval/voice/prepare";

interface Row { asr: string; clip: string; locale: string; cer: number; verdict_err: number; pass: boolean; heard: string }
interface Report { date: string; texts: Record<string, { text: string; spoken: string; verdict: string }>; rows: Row[]; passed: string[]; chosen: Record<string, string> }

const catalog = loadCatalog();
const reportPath = join(__dirname, "..", voiceConfig.reportDir, `${voiceConfig.reportPrefix}-2026-12-17.json`);
const report = JSON.parse(readFileSync(reportPath, "utf8")) as Report;
const locales = Object.keys(voiceConfig.locales) as Locale[];

describe("nigerian voice settings", () => {
  it("covers site languages only, with two voices each and thresholds between 0 and 1", () => {
    for (const [locale, spec] of Object.entries(voiceConfig.locales)) {
      expect(site.locales).toContain(locale);
      expect(spec.voices.length).toBeGreaterThanOrEqual(2);
    }
    for (const v of [voiceConfig.maxCer, voiceConfig.maxVerdictError]) expect(v > 0 && v < 1).toBe(true);
  });

  it.each(locales)("%s reads its own verdict and installer question, not English", (locale) => {
    const said = voiceText(catalog, locale, voiceConfig.sample)!;
    expect(said.text.startsWith(said.verdict)).toBe(true);
    expect(said.text).toContain(formatMessage(locale, "questionsBlock.title"));
    const keys = ["looks_right", "check_before_you_pay", "dont_pay_yet"].map((k) => `verdict.${k}`);
    expect(keys.map((k) => formatMessage(locale, k))).toContain(said.verdict);
    expect(keys.map((k) => formatMessage("en", k))).not.toContain(said.verdict);
  });
});

describe("recorded voice run", () => {
  it.each(locales)("%s: the report measured the words the clip would read today", (locale) => {
    expect(report.texts[locale]).toEqual(voiceText(catalog, locale, voiceConfig.sample));
  });

  it("marks each reading against today's thresholds", () => {
    expect(report.rows.length).toBeGreaterThan(0);
    for (const r of report.rows) expect(r.pass).toBe(r.cer <= voiceConfig.maxCer && r.verdict_err <= voiceConfig.maxVerdictError);
  });

  it("passes exactly the languages with a passing reading, and picks a passing clip for each", () => {
    const passing = [...new Set(report.rows.filter((r) => r.pass).map((r) => r.locale))].sort();
    expect([...report.passed].sort()).toEqual(passing);
    expect(Object.keys(report.chosen).sort()).toEqual(passing);
    for (const [locale, clip] of Object.entries(report.chosen)) {
      expect(report.rows.some((r) => r.locale === locale && r.clip === clip && r.pass)).toBe(true);
    }
  });

  it("the written report names the same passing languages", () => {
    const md = readFileSync(reportPath.replace(/\.json$/, ".md"), "utf8");
    const line = md.split("\n").find((l) => l.startsWith("Passed:"));
    expect(line).toBe(`Passed: ${report.passed.length ? report.passed.join(", ") : "none"}.`);
  });
});
