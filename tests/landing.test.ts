// The landing page: its figures come from the data files, every list in config/landing.json has copy in both languages,
// and the device-frame pictures exist at the size the config promises. Expected figures are worked out from the same data
// files in the test, so a data refresh does not break it; only the shape and the arithmetic are fixed here.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import landing from "@config/landing.json";
import access from "@data/access.json";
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

  it("works the people without electricity out from the World Bank figures", () => {
    const without = 100 - access.percentWithAccess;
    expect(facts.access.withoutMillions).toBe(Math.round((access.population * without) / 100 / 1e6));
    expect(facts.access.percentWithout).toBeCloseTo(without, 6);
    expect(facts.access.year).toBe(access.year);
    expect(facts.access.source).toMatch(/^https:\/\/api\.worldbank\.org\/.*EG\.ELC\.ACCS\.ZS/);
    expect(access.populationSource).toMatch(/SP\.POP\.TOTL.*date=/);
    expect(access.populationSource).toContain(`date=${access.year}`);
    expect(access.source).toContain(`date=${access.year}`);
  });

  it("links every figure to an https source", () => {
    for (const href of [facts.access.source, facts.petrol.source, facts.generator.source, facts.season.source]) expect(href).toMatch(/^https:\/\//);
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
        ...(["access", "petrol", "generator", "season"] as const).flatMap((id) =>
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

describe("landing story order and step 1 picture", () => {
  const webpSize = (file: string) => {
    const b = readFileSync(file);
    expect(b.toString("ascii", 0, 4)).toBe("RIFF");
    expect(b.toString("ascii", 8, 16)).toBe("WEBPVP8 ");
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff, bytes: b.byteLength };
  };

  it("puts the problem before the product on the page", () => {
    const page = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
    const why = page.indexOf("<WhyItMatters");
    const how = page.indexOf("<HowItWorks");
    expect(why).toBeGreaterThan(0);
    expect(how).toBeGreaterThan(why);
    expect(page.match(/<WhyItMatters/g)).toHaveLength(1);
  });

  it("shows the live read pictures at the configured size, under 200 KB together, from a recorded read", () => {
    let bytes = 0;
    for (const kind of ["photo", "lines"] as const) {
      const shot = landing.reader[kind];
      const size = webpSize(join(process.cwd(), "public", shot.file));
      expect([size.width, size.height]).toEqual([shot.width, shot.height]);
      bytes += size.bytes;
    }
    expect(bytes).toBeLessThan(200 * 1024);
    expect(existsSync(join(process.cwd(), landing.reader.record))).toBe(true);
  });

  it("calls the step 1 picture what the record says it is: a picture drawn in the browser is never called a photo", () => {
    const record = readFileSync(join(process.cwd(), landing.reader.record), "utf8");
    if (!/drawn in the browser/.test(record)) return;
    for (const locale of ["en", "ms"] as const) {
      for (const key of ["caption", "photoAlt", "linesAlt"]) {
        const text = formatMessage(locale, `landing.how.reader.${key}`);
        expect(text).not.toMatch(/photograph|\bphoto\b|difoto|\bfoto\b/i);
      }
    }
    expect(formatMessage("en", "landing.how.reader.caption")).toContain("drawn in the browser");
    expect(formatMessage("ms", "landing.how.reader.caption")).toContain("dilukis dalam pelayar");
  });

  it("names who it is for in the hero and lists Ask under What you get, in every language that has the line", () => {
    expect(en.home.audience).toContain("families in Nigeria");
    expect(ms.home.audience).toContain("keluarga di Nigeria");
    expect(formatMessage("pcm", "home.audience")).toContain("families for Nigeria");
    // The yellow tagline stays one short line; who it is for sits below it at reading size.
    for (const locale of ["en", "ms", "pcm"] as const) expect(formatMessage(locale, "home.subtitle").length).toBeLessThanOrEqual(32);
    const page = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(page.indexOf('"home.audience"')).toBeGreaterThan(page.indexOf('"home.subtitle"'));
    expect(landing.gets).toContain("ask");
    for (const locale of ["en", "ms"] as const) {
      const text = formatMessage(locale, "landing.gets.ask.text", { ask: formatMessage(locale, "ask.title"), chip: formatMessage(locale, "ask.chips.ac") });
      expect(text).toContain(formatMessage(locale, "ask.chips.ac"));
      expect(text).not.toMatch(/[{}]/);
    }
  });
});
