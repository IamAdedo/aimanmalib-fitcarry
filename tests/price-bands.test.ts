import { describe, expect, it } from "vitest";
import panelPrices from "@data/harga/panel.json";
import batteryPrices from "@data/harga/battery.json";
import inverterPrices from "@data/harga/inverter.json";
import cities from "@data/cities.json";
import { defaultRules, runCheck } from "@/engine";
import { buildCatalog } from "@/check/catalog";
import { emptyDraft, toEngineInput } from "@/check/draft";
import { buildPriceBands, unitPrice, type PriceListingFile } from "@/check/price-bands";

const FILES = [panelPrices, batteryPrices, inverterPrices] as PriceListingFile[];
const rules = { ...defaultRules, priceCheck: { ...defaultRules.priceCheck, bandMargin: 0.1 } };

// A frozen fixture, so the arithmetic does not depend on the shop prices in data/harga.
const fixture: PriceListingFile[] = [
  {
    category: "inverter",
    unit: "NGN per inverter kVA",
    listings: [
      { product: "a", shop: "A", kva: 5, price: 500000, source: "https://a.example/1", retrieved: "2026-12-01" },
      { product: "b", shop: "B", kva: 5, price: 700000, source: "https://b.example/1", retrieved: "2026-12-03" },
      { product: "c", shop: "B", kva: 2.5, price: 300000, source: "https://b.example/2", retrieved: "2026-12-02" },
      { product: "undated", shop: "C", kva: 5, price: 50000, source: "https://c.example/1", retrieved: "" },
    ],
  },
  {
    category: "battery",
    unit: "NGN per usable battery kWh",
    listings: [{ product: "d", shop: "D", volts: 12, ah: 200, chemistry: "tubular", price: 360000, source: "https://d.example/1", retrieved: "2026-11-30" }],
  },
];

describe("price listing files", () => {
  for (const file of FILES) {
    it(`${file.category}: every listing is dated, sourced and convertible, from enough distinct pages`, () => {
      expect(file.listings.length).toBeGreaterThan(0);
      for (const l of file.listings) {
        expect(l.source, l.product).toMatch(/^https:\/\//);
        expect(l.retrieved, l.product).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(unitPrice(file.category, l), l.product).toBeGreaterThan(0);
      }
      expect(new Set(file.listings.map((l) => l.source)).size).toBeGreaterThanOrEqual(defaultRules.priceCheck.minSourcesPerCategory);
    });
  }
});

describe("buildPriceBands", () => {
  const { bands, sources } = buildPriceBands(fixture, rules);

  it("runs from the cheapest to the dearest listing in the engine's unit, widened by the margin", () => {
    expect(bands.inverter!.low).toBeCloseTo(100000 * 0.9);
    expect(bands.inverter!.high).toBeCloseTo(140000 * 1.1);
  });

  it("skips undated listings and counts distinct source pages", () => {
    expect(bands.inverter!.sources).toBe(3);
  });

  it("measures batteries per usable kWh with the chemistry's depth of discharge", () => {
    const usable = (12 * 200 * rules.battery.depthOfDischarge.tubular) / 1000;
    expect(bands.battery!.low).toBeCloseTo((360000 / usable) * 0.9);
    expect(bands.battery!.sources).toBe(1);
    expect(bands.panel).toBeUndefined();
  });

  it("names the shops used and the latest reading date", () => {
    expect(sources).toEqual({ shops: ["A", "B", "D"], retrieved: "2026-12-03" });
  });

  it("gives no bands and no sources for empty files", () => {
    expect(buildPriceBands([], rules)).toEqual({ bands: {}, sources: null });
  });
});

describe("price bands reach the engine", () => {
  const catalog = buildCatalog(() => Array(12).fill(5), cities.cities[0]!.id);

  it("the catalog carries a band for each priced part, with enough sources to be used", () => {
    for (const c of ["panel", "battery", "inverter"] as const) {
      expect(catalog.priceBands[c]!.sources).toBeGreaterThanOrEqual(defaultRules.priceCheck.minSourcesPerCategory);
      expect(catalog.priceBands[c]!.low).toBeLessThan(catalog.priceBands[c]!.high);
    }
    expect(catalog.priceSources!.shops.length).toBeGreaterThan(0);
  });

  it("a typed quote is compared with them: an inverter priced far above the band is flagged", () => {
    const high = catalog.priceBands.inverter!.high;
    const draft = emptyDraft(catalog);
    draft.items = [{ key: "i", category: "inverter", qty: 1, kva: 5, watts: 4000, unitPrice: Math.ceil(high * 5 * 2), warrantyYears: null }];
    const input = toEngineInput(draft, catalog);
    expect(input.priceBands).toBe(catalog.priceBands);
    const check = runCheck({ ...input, loads: [] }).checks.priceCheck;
    expect(check.reason).toBe("above_band");
    expect(check.status).toBe("warn");
  });
});
