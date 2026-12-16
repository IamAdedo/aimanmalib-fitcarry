// The landing page's year of sunshine and "E fit carry?" (config/landing.json pidgin): the bars are the city's NASA POWER
// file, the Pidgin band is what the engine says for the sample, and the clip is that sample's own recording. Expected
// values are read from the same data files and engine here, so a data or rule refresh does not break the test.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import landing from "@config/landing.json";
import made from "@data/audio/clips.json";
import { loadCatalog, readIrradianceSource } from "@/check/load-catalog";
import { toEngineInput } from "@/check/draft";
import { sampleDraft } from "@/check/samples";
import { cityOf, resultLead } from "@/check/result-context";
import { runCheck } from "@/engine";
import { formatMessage } from "@/i18n/format";
import { landingFacts } from "@/landing/facts";
import { pidginListen, pidginVerdict } from "@/landing/pidgin";

const catalog = loadCatalog();
const facts = landingFacts(catalog, { cityId: landing.facts.city, generatorKva: landing.facts.generatorKva }, readIrradianceSource(landing.facts.city));

describe("year of sunshine", () => {
  it("draws the twelve monthly values of the configured city's NASA POWER file", () => {
    const file = JSON.parse(readFileSync(join(process.cwd(), "data/irradiance", `${landing.facts.city}.json`), "utf8")) as { monthly: number[] };
    expect(file.monthly).toHaveLength(12);
    expect(facts.season.monthly).toEqual(file.monthly);
    expect(facts.season.monthly[facts.season.dullMonth]).toBe(Math.min(...file.monthly));
    expect(facts.season.monthly[facts.season.brightMonth]).toBe(Math.max(...file.monthly));
  });

  it("has a caption in both full languages", () => {
    for (const locale of ["en", "ms"] as const) {
      const caption = formatMessage(locale, "landing.why.season.chart", { city: facts.season.city });
      expect(caption).toContain(facts.season.city);
      expect(caption).not.toMatch(/landing\.|\{/);
    }
  });
});

describe("E fit carry?", () => {
  const t = (key: string, params?: Record<string, string | number>) => formatMessage("en", key, params);

  it("shows the engine's verdict for the configured sample in the configured language", () => {
    const v = pidginVerdict(catalog)!;
    const sample = catalog.samples.find((s) => s.id === landing.pidgin.sample)!;
    const result = runCheck(toEngineInput(sampleDraft(sample), catalog));
    expect(v.lang).toBe(landing.pidgin.locale);
    expect(v.verdict).toBe(formatMessage(v.lang, `verdict.${result.verdict}`));
    const draft = sampleDraft(sample);
    expect(v.lead).toBe(resultLead((k, p) => formatMessage(v.lang, k, p), draft, cityOf(catalog, draft)!));
    expect(v.why?.text).toBeTruthy();
  });

  it("plays that sample's own recording in that language, labelled in the visitor's language", () => {
    const clip = made.clips.find((c) => c.sample === landing.pidgin.sample && c.locale === landing.pidgin.locale)!;
    const listen = pidginListen(t)!;
    expect(listen.file).toBe(clip.file);
    expect(listen.text).toBe(clip.text);
    expect(listen.lang).toBe(landing.pidgin.locale);
    expect(listen.labels.play).toBe(t("listen.play"));
    expect(listen.labels.other).toBe("");
  });

  it("has its copy in English, Malay and Pidgin, with the same Pidgin title in each", () => {
    for (const locale of ["en", "ms", "pcm"] as const)
      for (const part of ["title", "text", "listen", "note"]) expect(formatMessage(locale, `landing.pidgin.${part}`)).not.toContain("landing.");
    const title = formatMessage("pcm", "landing.pidgin.title");
    expect(formatMessage("en", "landing.pidgin.title")).toBe(title);
    expect(formatMessage("ms", "landing.pidgin.title")).toBe(title);
  });
});
