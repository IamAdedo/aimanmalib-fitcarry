// The landing page: its figures come from the data files, every list in config/landing.json has copy in both languages,
// and the device-frame pictures exist at the size the config promises. Expected figures are worked out from the same data
// files in the test, so a data refresh does not break it; only the shape and the arithmetic are fixed here.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import landing from "@config/landing.json";
import access from "@data/access.json";
import check from "@config/check.json";
import readA from "@data/samples/read-a.json";
import fuel from "@data/fuel.json";
import generators from "@data/generators.json";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { loadCatalog, readIrradianceSource } from "@/check/load-catalog";
import { extremes, landingFacts, yearsOf } from "@/landing/facts";
import { cropKinds, cropProps, cropSrc, factParams, shotKinds, shotSrc, stepKinds } from "@/landing/view";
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
    for (const href of [facts.access.source, facts.study.source, facts.petrol.source, facts.generator.source, facts.season.source]) expect(href).toMatch(/^https:\/\//);
  });
});

describe("landing copy", () => {
  const groups: [string, string[], string[]][] = [
    ["how", landing.steps, ["title", "text", "alt"]],
    ["gets", landing.gets, ["title", "text", "alt"]],
    ["gets", landing.getsMore, ["title", "text"]],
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
        ...(["access", "study", "petrol", "generator", "season"] as const).flatMap((id) =>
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
    for (const kind of shotKinds) {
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

describe("what you get: large pieces of one result", () => {
  const each = (check: (kind: (typeof cropKinds)[number], locale: "en" | "ms" | "pcm") => void) => {
    for (const kind of cropKinds) for (const locale of ["en", "ms", "pcm"] as const) check(kind, locale);
  };

  it("has every picture, light and dark, at its recorded size, each copy the browser can pick under 200 KB", () => {
    each((kind, locale) => {
      const { picture } = cropProps(kind, locale);
      for (const scheme of ["light", "dark"] as const) {
        const src = cropSrc(kind, locale, scheme);
        const png = readFileSync(join(process.cwd(), "public", src));
        expect([png.readUInt32BE(16), png.readUInt32BE(20)], src).toEqual([picture.width, picture.height]);
        expect(png.byteLength, src).toBeLessThan(300 * 1024);
        for (const width of landing.crops.webp.widths)
          expect(readFileSync(join(process.cwd(), "public", src.replace(/\.png$/, `-${width}.webp`))).byteLength, src).toBeLessThan(200 * 1024);
      }
    });
  });

  it("gives every numbered tab a note in each language, top to bottom and clear of each other on a 320 px phone", () => {
    each((kind, locale) => {
      const { picture, marks } = cropProps(kind, locale);
      const shown = (280 / picture.width) * picture.height;
      marks.forEach((mark, i) => {
        const key = `landing.gets.${kind}.notes.${mark.id}`;
        expect(formatMessage(locale, key)).not.toContain("landing.");
        if (locale !== "en") expect(formatMessage(locale, key)).not.toBe(formatMessage("en", key));
        expect(mark.top).toBeLessThan(100);
        expect(((mark.top - (marks[i - 1]?.top ?? 0)) / 100) * shown, `${kind} ${locale} ${mark.id}`).toBeGreaterThanOrEqual(i ? 30 : 14);
      });
    });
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

  it("gives every step its own phone picture, each copy the browser can pick under 200 KB", () => {
    expect(stepKinds).toEqual(["quote", "home", "result"]);
    for (const kind of stepKinds)
      for (const locale of landing.shots.locales)
        for (const pattern of [landing.shots[kind].file, landing.shots[kind].dark])
          for (const width of landing.shots[kind].webp.widths) {
            const file = join(process.cwd(), "public", pattern.replace("{locale}", locale).replace(/\.png$/, `-${width}.webp`));
            expect(readFileSync(file).byteLength, file).toBeLessThan(200 * 1024);
          }
  });

  it("lays the quote 'Try ours' sends over the first phone, at the configured size", () => {
    expect(landing.slip.source).toBe(check.tryOurs.photo);
    const size = webpSize(join(process.cwd(), "public", landing.slip.file));
    expect([size.width, size.height]).toEqual([landing.slip.width, landing.slip.height]);
    expect(size.bytes).toBeLessThan(60 * 1024);
  });

  it("says the quote is made up, never calls the drawn picture a photo, and gives its real total", () => {
    for (const locale of ["en", "ms", "pcm"] as const)
      for (const key of ["caption", "slipAlt", "quote.alt"]) expect(formatMessage(locale, `landing.how.${key}`)).not.toMatch(/photograph|\bphoto\b|difoto|\bfoto\b/i);
    expect(formatMessage("en", "landing.how.caption")).toContain("made up");
    expect(formatMessage("ms", "landing.how.caption")).toContain("rekaan");
    const total = new Intl.NumberFormat("en").format(readA.reading.quote_total);
    for (const locale of ["en", "ms", "pcm"] as const) expect(formatMessage(locale, "landing.how.slipAlt")).toContain(total);
  });

  it("names who it is for in the hero and lists Ask under What you get, in every language that has the line", () => {
    expect(en.home.audience).toContain("families in Nigeria");
    expect(ms.home.audience).toContain("keluarga di Nigeria");
    expect(formatMessage("pcm", "home.audience")).toContain("families for Nigeria");
    // The yellow tagline stays one short line; who it is for sits below it at reading size.
    for (const locale of ["en", "ms", "pcm"] as const) expect(formatMessage(locale, "home.subtitle").length).toBeLessThanOrEqual(32);
    const page = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(page.indexOf('"home.audience"')).toBeGreaterThan(page.indexOf('"home.subtitle"'));
    expect(landing.getsMore).toContain("ask");
    for (const locale of ["en", "ms"] as const) {
      const text = formatMessage(locale, "landing.gets.ask.text", { ask: formatMessage(locale, "ask.title"), chip: formatMessage(locale, "ask.chips.ac") });
      expect(text).toContain(formatMessage(locale, "ask.chips.ac"));
      expect(text).not.toMatch(/[{}]/);
    }
  });
});
