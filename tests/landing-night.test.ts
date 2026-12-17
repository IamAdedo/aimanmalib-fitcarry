// "One night" and the sun strip on the landing page (ADR 0054): each figure is worked out again here from the engine and
// the data files, so the drawing cannot drift from the check. Only the shape and the arithmetic are fixed; a rule, sample
// or price change moves the expected values with it.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import landing from "@config/landing.json";
import rules from "@config/rules.json";
import fuel from "@data/fuel.json";
import generators from "@data/generators.json";
import { loadCatalog, readIrradianceSource } from "@/check/load-catalog";
import { toEngineInput } from "@/check/draft";
import { sampleDraft } from "@/check/samples";
import { runCheck } from "@/engine";
import { landingFacts } from "@/landing/facts";
import { nightFacts } from "@/landing/night";
import { stackLevels, sunStrip } from "@/landing/sunshine";
import { nightParams } from "@/landing/view";
import { formatMessage } from "@/i18n/format";
import { NightBars } from "@/components/landing/NightBars";
import { SunStrip } from "@/components/landing/SunStrip";

const catalog = loadCatalog();
const facts = landingFacts(catalog, { cityId: landing.facts.city, generatorKva: landing.facts.generatorKva }, readIrradianceSource(landing.facts.city));
const night = nightFacts(catalog, facts.generator);
const perHour = landing.facts.generatorKva * generators.litresPerHourPerKva * fuel.petrol.nairaPerLitre;

describe("one night", () => {
  it("starts with the generator alone for the check's default night, priced at the ledger's generator hour", () => {
    const [first] = night.lines;
    expect(first).toMatchObject({ id: "generator", batteryHours: 0, nightHours: rules.inputs.nightHoursDefault });
    expect(first!.naira).toBeCloseTo(rules.inputs.nightHoursDefault * perHour, 6);
    expect(night.nairaPerHour).toBeCloseTo(perHour, 6);
  });

  it("takes each configured sample's battery hours from the engine's night-battery check", () => {
    expect(night.lines.map((l) => l.id)).toEqual(["generator", ...landing.night.samples]);
    for (const id of landing.night.samples) {
      const sample = catalog.samples.find((s) => s.id === id)!;
      const result = runCheck(toEngineInput(sampleDraft(sample), catalog));
      const { hours, nightHours } = result.checks.nightBattery.values as { hours: number; nightHours: number };
      const line = night.lines.find((l) => l.id === id)!;
      const carried = Math.min(hours, nightHours);
      expect(line.verdict).toBe(result.verdict);
      expect(line.batteryHours).toBeCloseTo(carried, 9);
      expect(line.batteryHours + line.generatorHours).toBeCloseTo(nightHours, 9);
      expect(line.naira).toBeCloseTo((nightHours - carried) * perHour, 6);
    }
  });

  it("shows a battery that runs flat before morning and one that carries the night (the samples it is drawn from)", () => {
    const [, short, carries] = night.lines;
    expect(short!.generatorHours).toBeGreaterThan(0);
    expect(carries!.generatorHours).toBe(0);
    expect(carries!.naira).toBe(0);
  });

  it("drops a sample that does not exist rather than drawing a guess", () => {
    expect(nightFacts(catalog, facts.generator, ["no-such-sample"]).lines.map((l) => l.id)).toEqual(["generator"]);
  });

  it("draws each bar's sun and ink to the hours, and fills every placeholder in both languages", () => {
    for (const locale of ["en", "ms"] as const) {
      const t = (key: string, params?: Record<string, string | number>) => formatMessage(locale, key, params);
      const n = nightParams(night, facts, locale);
      const html = renderToStaticMarkup(
        NightBars({ night, t, hours: n.hours, naira: n.naira, lineName: (l) => l.id, note: t("landing.why.night.note", n.row) }),
      );
      expect(html).not.toMatch(/\{\w+\}|landing\./);
      for (const part of ["value", "text", "source", "note"]) expect(t(`landing.why.night.${part}`, n.row)).not.toMatch(/\{\w+\}|landing\./);
      expect(t("landing.why.night.value", n.row)).toContain(n.naira(night.lines[0]!.naira));
      const short = night.lines[1]!;
      const width = (short.batteryHours / night.scaleHours) * 240;
      expect(html).toContain(`class="onenight__battery" x="0" y="0" width="${width}"`);
      expect(html).toContain(`aria-label="a: `);
    }
  });
});

describe("sun strip", () => {
  const strip = sunStrip(catalog, landing.facts.city);

  it("has one sun per city, dimmest first, at the mean of its twelve months", () => {
    expect(strip.places).toHaveLength(catalog.cities.length);
    for (const p of strip.places) {
      const city = catalog.cities.find((c) => c.id === p.id)!;
      expect(p.mean).toBeCloseTo(city.psh.reduce((a, b) => a + b, 0) / 12, 9);
    }
    const means = strip.places.map((p) => p.mean);
    expect(means).toEqual([...means].sort((a, b) => a - b));
    expect(strip.low).toBe(strip.places[0]);
    expect(strip.high).toBe(strip.places.at(-1));
  });

  it("stacks suns that would overlap", () => {
    expect(stackLevels([0, 5, 20, 21, 22], 10)).toEqual([0, 1, 0, 1, 2]);
    const xs = strip.places.map((p) => p.mean * 50);
    const levels = stackLevels(xs, 13);
    for (let i = 0; i < xs.length; i++)
      for (let j = i + 1; j < xs.length; j++) if (levels[i] === levels[j]) expect(Math.abs(xs[i]! - xs[j]!)).toBeGreaterThanOrEqual(13);
  });

  it("marks the configured city and names both ends in both languages", () => {
    for (const locale of ["en", "ms"] as const) {
      const t = (key: string, params?: Record<string, string | number>) => formatMessage(locale, key, params);
      const html = renderToStaticMarkup(SunStrip({ strip, t, format: (v) => v.toFixed(1) }));
      expect(html.match(/<circle/g)).toHaveLength(catalog.cities.length);
      expect(html.match(/sunstrip__sun--marked/g)).toHaveLength(1);
      expect(html).toContain(strip.low.name);
      expect(html).toContain(strip.high.name);
      expect(html).not.toMatch(/\{\w+\}|landing\./);
    }
  });
});
