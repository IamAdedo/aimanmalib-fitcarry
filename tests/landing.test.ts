// The landing page: its figures come from the data files, every list in config/landing.json has copy in both languages,
// and the device-frame pictures exist at the size the config promises. Expected figures are worked out from the same data
// files in the test, so a data refresh does not break it; only the shape and the arithmetic are fixed here.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import landing from "@config/landing.json";
import fuel from "@data/fuel.json";
import generators from "@data/generators.json";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { loadCatalog, readIrradianceSource } from "@/check/load-catalog";
import { extremes, landingFacts, yearsOf } from "@/landing/facts";
import { factParams, shotSrc } from "@/landing/view";
import { formatMessage } from "@/i18n/format";

const catalog = loadCatalog();
const facts = landingFacts(catalog, { cityId: landing.facts.city, generatorKva: landing.facts.generatorKva }, readIrradianceSource(landing.facts.city));

describe("landing facts", () => {
  it("finds the dullest and brightest month", () => {
    expect(extremes([5, 4, 6, 3, 6])).toEqual({ low: 3, high: 2 });
  });

  it("reads the years out of NASA POWER's period line", () => {
    expect(yearsOf("25-year Climatologies (January 2001 - December 2025)")).toBe("2001–2025");
    expect(yearsOf("no years here")).toBe("");
  });

  it("works the generator cost out from the fuel and generator data", () => {
    const litres = landing.facts.generatorKva * generators.litresPerHourPerKva;
    expect(facts.generator.litresPerHour).toBeCloseTo(litres, 6);
    expect(facts.generator.nairaPerHour).toBeCloseTo(litres * fuel.petrol.nairaPerLitre, 6);
    expect(facts.generator.models).toBe(generators.models.length);
    expect(facts.petrol.nairaPerLitre).toBe(fuel.petrol.exact);
  });

  it("takes the season gap from the configured city's sunshine", () => {
    const city = catalog.cities.find((c) => c.id === landing.facts.city)!;
    const { low, high } = extremes(city.psh);
    expect(facts.season.city).toBe(city.name);
    expect(facts.season.dropPercent).toBe(Math.round((1 - city.psh[low]! / city.psh[high]!) * 100));
    expect(facts.season.source).toMatch(/^https:\/\/power\.larc\.nasa\.gov\//);
    expect(facts.counts.cities).toBe(catalog.cities.length);
  });

  it("links every figure to an https source", () => {
    for (const href of [facts.petrol.source, facts.generator.source, facts.season.source]) expect(href).toMatch(/^https:\/\//);
  });
});

describe("landing copy", () => {
  const groups: [string, string[], string[]][] = [
    ["how", landing.steps, ["title", "text"]],
    ["gets", landing.gets, ["title", "text"]],
    ["faq", landing.faq, ["q", "a"]],
  ];

  it("has copy in both languages for every listed item", () => {
    for (const locale of ["en", "ms"] as const) {
      for (const [group, ids, parts] of groups)
        for (const id of ids) for (const part of parts) expect(formatMessage(locale, `landing.${group}.${id}.${part}`)).not.toContain("landing.");
      for (const id of landing.limits) expect(formatMessage(locale, `landing.limits.${id}`)).not.toContain("landing.");
      for (const id of landing.data) expect(formatMessage(locale, `landing.data.${id}`)).not.toContain("landing.");
    }
  });

  it("asks at least five questions and fills every placeholder", () => {
    expect(landing.faq.length).toBeGreaterThanOrEqual(5);
    for (const locale of ["en", "ms"] as const) {
      const p = factParams(facts, locale);
      const lines = [
        ...(["petrol", "generator", "season"] as const).flatMap((id) =>
          ["value", "text", "source"].map((part) => formatMessage(locale, `landing.why.${id}.${part}`, p[id])),
        ),
        ...landing.data.map((id) => formatMessage(locale, `landing.data.${id}`, p.data)),
      ];
      for (const line of lines) expect(line).not.toMatch(/\{\w+\}/);
    }
  });

  it("keeps the Malay and English landing keys in step", () => {
    expect(Object.keys(ms.landing).sort()).toEqual(Object.keys(en.landing).sort());
  });
});

describe("landing screenshots", () => {
  it("has each device picture in both languages at the configured size", () => {
    for (const kind of ["phone", "desktop"] as const) {
      for (const locale of ["en", "ms"] as const) {
        const file = join(process.cwd(), "public", shotSrc(kind, locale));
        expect(existsSync(file)).toBe(true);
        const png = readFileSync(file);
        expect(png.readUInt32BE(16)).toBe(landing.shots[kind].width);
        expect(png.readUInt32BE(20)).toBe(landing.shots[kind].height);
        expect(png.byteLength).toBeLessThan(300 * 1024);
      }
    }
  });
});
