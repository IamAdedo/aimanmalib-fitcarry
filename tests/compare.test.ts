// Compare quotes (ADR 0043): the set of quotes next to the form, the order of merit, the "made big enough" total and the
// bars. Samples are read for their shape; the sums use quotes frozen here, so editing data/samples does not break them.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import cities from "@data/cities.json";
import check from "@config/check.json";
import { buildCatalog } from "@/check/catalog";
import {
  addQuote, afterFix, asCompareSet, atSampleHome, compareSamples, compareSides, dropQuote, measureOf, openQuote, quotesOf, samplesToCompare, standing,
  type QuoteLines, type Side, type Working,
} from "@/check/compare";
import { emptyDraft, type Draft, type ItemRow } from "@/check/draft";
import { loadCatalog, readSamples } from "@/check/load-catalog";
import type { ProtectionKind } from "@/engine";
import { formatNaira } from "@/i18n/display";

const PSH = [4.92, 4.79, 4.98, 5.03, 4.68, 3.95, 3.82, 4.11, 4.2, 4.65, 5.02, 4.96];
const samples = readSamples();
const catalog = buildCatalog(() => PSH, cities.cities[0]!.id, samples);

const row = (r: Partial<ItemRow> & Pick<ItemRow, "category">): ItemRow => ({ key: JSON.stringify(r), qty: 1, unitPrice: null, warrantyYears: 2, ...r });
const safety = catalog.protectionKinds.map((kind: ProtectionKind) => row({ category: "protection", kind }));
const inverter = row({ category: "inverter", kva: 5, watts: 5000, systemVolts: 48, mpptMaxPvWatts: 8000, unitPrice: 800_000 });
const small: QuoteLines = {
  items: [inverter, row({ category: "battery", qty: 4, volts: 12, ah: 100, chemistry: "tubular", unitPrice: 200_000 }), row({ category: "panel", qty: 2, watts: 500, unitPrice: 100_000 }), ...safety],
  quoteTotal: 1_800_000,
};
const enough: QuoteLines = {
  items: [inverter, row({ category: "battery", qty: 4, volts: 51.2, ah: 100, chemistry: "lifepo4", unitPrice: 900_000 }), row({ category: "panel", qty: 14, watts: 500, unitPrice: 100_000 }), ...safety],
  quoteTotal: 5_800_000,
};
const home: Draft = {
  ...emptyDraft(catalog),
  loads: [{ id: "x", qty: 1, dayHours: 4, nightHours: 12, other: { name: "Fridges", watts: 500 } }],
  nightHours: 12,
};
const one = (lines: QuoteLines): Working => ({ draft: { ...home, ...lines }, set: null });
const pair = addQuote(one(small), enough);

describe("the set of quotes next to the form", () => {
  it("keeps one home and opens each quote's own lines", () => {
    expect(pair.set?.active).toBe(1);
    expect(pair.draft.items).toBe(enough.items);
    const first = openQuote(pair, 0);
    expect(first.draft.items).toBe(small.items);
    expect(first.draft.quoteTotal).toBe(small.quoteTotal);
    expect(first.draft.loads).toBe(home.loads);
  });

  it("carries an edit of the open quote into the comparison and back", () => {
    const edited: Working = { ...pair, draft: { ...pair.draft, quoteTotal: 1 } };
    expect(quotesOf(edited).map((q) => q.quoteTotal)).toEqual([small.quoteTotal, 1]);
    expect(openQuote(openQuote(edited, 0), 1).draft.quoteTotal).toBe(1);
  });

  it("stops at the limit", () => {
    expect(addQuote(pair, small, 2)).toBe(pair);
  });

  it("drops the open quote or another one, and one quote left is no comparison", () => {
    expect(dropQuote(pair, 1)).toMatchObject({ set: null, draft: { quoteTotal: small.quoteTotal } });
    expect(dropQuote(pair, 0)).toMatchObject({ set: null, draft: { quoteTotal: enough.quoteTotal } });
    const three = addQuote(pair, { items: [], quoteTotal: 3 });
    const left = dropQuote(three, 0);
    expect(left.set?.active).toBe(1);
    expect(left.draft.quoteTotal).toBe(3);
  });

  it("does not leave a made-up mark on a quote that is not", () => {
    expect(addQuote({ draft: { ...home, ...small, sampleId: "a" }, set: null }, enough).draft.sampleId).toBeUndefined();
  });

  it("reads back only a whole set", () => {
    expect(asCompareSet(JSON.parse(JSON.stringify(pair.set)))).not.toBeNull();
    for (const bad of [null, {}, { version: 1, quotes: [small], active: 0 }, { version: 1, quotes: [small, {}], active: 0 }, { version: 1, quotes: [small, enough], active: 2 }])
      expect(asCompareSet(bad)).toBeNull();
  });
});

describe("which quote does best", () => {
  const sides = compareSides(pair, catalog)!;

  it("goes by the answer, not the price", () => {
    expect(sides.map((s) => s.result.verdict)).toEqual(["dont_pay_yet", "looks_right"]);
    const s = standing(sides);
    expect(s).toMatchObject({ kind: "best", side: { n: 2 }, rival: { n: 1 }, gap: 4_000_000 });
  });

  it("says so when none is ready, and names the cheaper of equals", () => {
    const none = compareSides(addQuote(one(small), small), catalog)!;
    expect(standing(none)).toEqual({ kind: "none_ready" });
    const level = compareSides(addQuote(one(enough), { ...enough, quoteTotal: 5_000_000 }), catalog)!;
    expect(standing(level)).toMatchObject({ kind: "level", low: { n: 2 } });
    const unpriced: Side[] = level.map((s, i) => (i ? { ...s, total: null } : s));
    expect(standing(unpriced)).toMatchObject({ kind: "level", low: null });
  });

  it("waits while a quote is still empty", () => {
    expect(compareSides(addQuote(one(small), emptyDraft(catalog)), catalog)).toBeNull();
    expect(compareSides(one(small), catalog)).toBeNull();
  });
});

describe("made big enough", () => {
  const sides = compareSides(pair, catalog)!;

  it("adds the engine's own extra batteries and panels at the quote's prices", () => {
    const { battery, panels } = sides[0]!.result.fix;
    const added = battery!.sameType!.unitsAdd * 200_000 + panels!.add * 100_000;
    expect(added).toBeGreaterThan(0);
    expect(sides[0]!.afterFix).toEqual({ kind: "known", total: 1_800_000 + added });
  });

  it("adds nothing to a quote that is big enough", () => {
    expect(sides[1]!.afterFix).toEqual({ kind: "none", total: enough.quoteTotal });
  });

  it("does not guess: no battery price, a larger inverter, an unstated size or no total leave it unknown", () => {
    const run = (change: (r: ItemRow) => ItemRow, total: number | null = 1_800_000) => {
      const s = compareSides(addQuote(one({ items: small.items.map(change), quoteTotal: total }), enough), catalog)![0]!;
      return afterFix(s.result, total).kind;
    };
    expect(run((r) => r)).toBe("known");
    expect(run((r) => (r.category === "battery" ? { ...r, unitPrice: null } : r))).toBe("unknown");
    expect(run((r) => (r.category === "inverter" ? { ...r, kva: 0.3, watts: 240 } : r))).toBe("unknown");
    expect(run((r) => (r.category === "battery" ? { ...r, ah: null } : r))).toBe("unknown");
    expect(run((r) => r, null)).toBe("unknown");
  });
});

describe("bars", () => {
  const { result } = compareSides(pair, catalog)![0]!;
  it("fill in proportion to the need and stop at a full bar", () => {
    const { inverterWatts, peakWatts } = result.checks.carry.values as Record<string, number>;
    expect(measureOf("carry", result, 100)!.fill).toBeCloseTo(inverterWatts! / peakWatts! / 100);
    expect(measureOf("carry", result, 1)!.fill).toBe(1);
  });
  it("are left out for checks without a size, or a size the quote does not state", () => {
    expect(measureOf("voltage", result)).toBeNull();
    const noPanels = compareSides(addQuote(one({ ...small, items: small.items.filter((r) => r.category !== "panel") }), enough), catalog)![0]!;
    expect(measureOf("panels", noPanels.result)).toBeNull();
  });
});

describe("made-up quotes side by side", () => {
  it("offers the configured pair, and only known samples", () => {
    expect(samplesToCompare(check.compare.samples.join(","), samples).map((s) => s.id)).toEqual(check.compare.samples);
    expect(samplesToCompare("nope,a", samples)).toEqual([]);
    expect(samplesToCompare("a,a", samples)).toEqual([]);
    expect(samplesToCompare(null, samples)).toEqual([]);
  });
  it("uses the first one's home for all, and drops the spoken result of the others", () => {
    const [a, b] = samplesToCompare(check.compare.samples.join(","), samples) as [(typeof samples)[0], (typeof samples)[0]];
    const now = compareSamples([a, b])!;
    expect(now.set?.active).toBe(0);
    expect(atSampleHome(now.draft, a)).toBe(true);
    const second = openQuote(now, 1).draft;
    expect(second.cityId).toBe(a.cityId);
    expect(atSampleHome(second, b)).toBe(JSON.stringify([a.cityId, a.loads, a.fuel]) === JSON.stringify([b.cityId, b.loads, b.fuel]));
    expect(compareSides(now, catalog)?.every((s) => s.madeUp)).toBe(true);
  });
});

describe("README", () => {
  it.each(["README.md", "README.ms.md"])("%s gives the example pair's totals as the page shows them", (file) => {
    const [cheap, dear] = compareSides(compareSamples(samplesToCompare(check.compare.samples.join(","), samples))!, loadCatalog())! as [Side, Side];
    const text = readFileSync(file, "utf8");
    for (const n of [cheap.total, dear.total, dear.total! - cheap.total!, cheap.afterFix.total]) expect(text).toContain(formatNaira("en", n!));
  });
});
