// /how-it-works and /about: every figure is the engine's or a data file's, the sky puts each city where it is, and every
// list in config/story.json has copy in both full languages.
import { describe, expect, it } from "vitest";
import story from "@config/story.json";
import limits from "@config/limits.json";
import rules from "@config/rules.json";
import citiesData from "@data/cities.json";
import en from "@messages/en.json";
import { priceFiles } from "@/check/catalog";
import { loadCatalog } from "@/check/load-catalog";
import { loadRealQuotes } from "@/check/real-quotes";
import type { Locale } from "@/config/site";
import { formatMessage } from "@/i18n/format";
import { quoteRows } from "@/story/quotes";
import { SKY, buildSky } from "@/story/sky";
import { workedExample } from "@/story/worked";

const catalog = loadCatalog();
const full: Locale[] = ["en", "ms"];

describe("the worked example", () => {
  const worked = workedExample(catalog, story.method.sample);
  const sum = Object.fromEntries(worked.sums.map((s) => [s.id, s.values]));

  it("multiplies out: the factors shown give the result shown", () => {
    const { carry, nightBattery: b, panels: p } = sum as Record<string, Record<string, number>>;
    expect(carry!.watts! / carry!.peak!).toBeCloseTo(carry!.ratio!, 6);
    expect((b!.nominal! * b!.share! * b!.efficiency!) / 10_000).toBeCloseTo(b!.usable!, 6);
    expect((b!.usable! / b!.need!) * b!.night!).toBeCloseTo(b!.hours!, 6);
    expect(p!.kwp! * p!.sun! * p!.factor!).toBeCloseTo(p!.made!, 6);
    expect((p!.made! / p!.need!) * 100).toBeCloseTo(p!.percent!, 6);
    expect(p!.factor).toBe(rules.pv.performanceRatio);
  });

  it.each(full)("leaves no placeholder unfilled in %s", (locale) => {
    for (const s of worked.sums)
      for (const part of ["title", "sum", "text"])
        expect(formatMessage(locale, `method.worked.${s.id}.${part}`, { ...s.values, city: worked.city, month: "July" })).not.toMatch(/[{}]|method\./);
  });

  it("refuses a sample that does not exist", () => {
    expect(() => workedExample(catalog, "nope")).toThrow(/no sample/);
  });
});

describe("the sky", () => {
  const sky = buildSky(catalog.cities);
  const at = (id: string) => sky.cities.find((c) => c.id === id)!;

  it("has every city, inside the picture", () => {
    expect(sky.cities.length).toBe(citiesData.cities.length);
    for (const c of sky.cities) {
      expect(c.x - c.r).toBeGreaterThanOrEqual(0);
      expect(c.x + c.r).toBeLessThanOrEqual(SKY.width);
      expect(c.y - c.r).toBeGreaterThanOrEqual(0);
      expect(c.y + c.r).toBeLessThanOrEqual(SKY.height);
    }
  });

  it("puts north up, east right, and sizes by the dullest month", () => {
    for (const a of citiesData.cities)
      for (const b of citiesData.cities) {
        if (a.lat > b.lat) expect(at(a.id).y).toBeLessThanOrEqual(at(b.id).y);
        if (a.lon > b.lon) expect(at(a.id).x).toBeGreaterThanOrEqual(at(b.id).x);
      }
    for (const c of catalog.cities) expect(at(c.id).hours).toBe(Math.min(...c.psh));
    expect(sky.dullest.r).toBe(SKY.minRadius);
    expect(sky.brightest.r).toBe(SKY.maxRadius);
  });

  it("names only cities that exist", () => {
    for (const [id, side] of Object.entries(story.method.map.labels)) {
      expect(at(id)).toBeDefined();
      expect(["left", "right", "above", "below", "above-left"]).toContain(side);
    }
  });
});

describe("the public quotes on /about", () => {
  const quotes = loadRealQuotes();

  it.each(full)("shows each with a system line, an answer and a reason in %s", (locale) => {
    const rows = quoteRows(quotes, catalog, locale);
    expect(rows.length).toBe(quotes.length);
    for (const r of rows) {
      expect(r.batteries).toBeGreaterThan(0);
      expect(r.panels).toBeGreaterThan(0);
      expect(r.panelWatts).toBeGreaterThan(0);
      expect(r.inverter).toMatch(/^[1-9][\d.]* kV?[AW]$/);
      expect(r.reason?.text).toBeTruthy();
      expect(r.reason?.text).not.toMatch(/[{}]/);
    }
    expect(quotes.some((q) => q.source.site === story.about.ownPage)).toBe(true);
    expect(rows.map((r) => r.posted)).toEqual(rows.map((r) => r.posted).sort().reverse());
  });

  it("keeps the page to the kind of poster: no link and no name reaches the rows", () => {
    expect(JSON.stringify(quoteRows(quotes, catalog, "en"))).not.toMatch(/https?:|www\./);
  });
});

describe("copy and config", () => {
  const text = (locale: Locale, key: string) => formatMessage(locale, key);

  it.each(full)("has copy for every list entry in %s", (locale) => {
    const keys = [
      ...story.method.checks.flatMap((id) => [`card.${id}`, `how.${id}`]),
      ...story.method.limits.map((id) => `landing.limits.${id}`),
      ...story.about.facts.flatMap((id) => [`about.facts.${id}.title`, `about.facts.${id}.text`]),
      ...story.about.next.map((id) => `about.next.${id}`),
    ];
    for (const key of keys) expect(text(locale, key)).not.toBe(key);
  });

  it("explains every check card and lists every price group", () => {
    expect([...story.method.checks].sort()).toEqual(Object.keys(en.card).sort());
    expect([...story.method.prices].sort()).toEqual(priceFiles.map((f) => f.category).sort());
  });

  it("states how long readings and links are kept from config/limits.json", () => {
    expect(en.method.privacy.file.text).toContain("{cacheDays}");
    expect(en.method.privacy.share.text).toContain("{shareDays}");
    expect(limits.retentionDays.extractCache).toBeGreaterThan(0);
  });
});
