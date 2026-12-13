// Price bands for the price check, built from the dated public shop listings in data/harga/<category>.json. Each listing
// is turned into the same unit the engine measures a quote in (₦ per panel watt, ₦ per usable battery kWh, ₦ per
// inverter kVA); the band runs from the cheapest to the dearest listing, widened by rules.priceCheck.bandMargin.
import type { PriceBand, PricedCategory } from "@/engine";
import { defaultRules, type Rules } from "@/engine/rules";

export interface PriceListing {
  product: string;
  shop: string;
  price: number;
  source: string;
  retrieved: string;
  watts?: number;
  volts?: number;
  ah?: number;
  chemistry?: string;
  kva?: number;
}

export interface PriceListingFile {
  category: PricedCategory;
  unit: string;
  listings: PriceListing[];
}

/** Where the bands came from, for the "How we checked" source line. */
export interface PriceSources {
  shops: string[];
  /** Latest retrieval date across the listings used (YYYY-MM-DD). */
  retrieved: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The listing in the engine's unit, or null when the listing lacks what that unit needs. */
export function unitPrice(category: PricedCategory, l: PriceListing, rules: Rules = defaultRules): number | null {
  if (!(l.price > 0) || !l.source || !DATE.test(l.retrieved)) return null;
  if (category === "panel") return l.watts && l.watts > 0 ? l.price / l.watts : null;
  if (category === "inverter") return l.kva && l.kva > 0 ? l.price / l.kva : null;
  const dod = (rules.battery.depthOfDischarge as Record<string, number>)[l.chemistry ?? ""];
  if (!dod || !l.volts || !l.ah) return null;
  const usableKwh = (l.volts * l.ah * dod) / 1000;
  return usableKwh > 0 ? l.price / usableKwh : null;
}

/** One band per category with at least one usable listing; `sources` counts distinct source pages. */
export function buildPriceBands(
  files: PriceListingFile[],
  rules: Rules = defaultRules,
): { bands: Partial<Record<PricedCategory, PriceBand>>; sources: PriceSources | null } {
  const bands: Partial<Record<PricedCategory, PriceBand>> = {};
  const shops = new Set<string>();
  let retrieved = "";
  const margin = rules.priceCheck.bandMargin;
  for (const file of files) {
    const used = file.listings.filter((l) => unitPrice(file.category, l, rules) !== null);
    if (!used.length) continue;
    const values = used.map((l) => unitPrice(file.category, l, rules) as number);
    bands[file.category] = {
      low: Math.min(...values) * (1 - margin),
      high: Math.max(...values) * (1 + margin),
      sources: new Set(used.map((l) => l.source)).size,
    };
    for (const l of used) {
      shops.add(l.shop);
      if (l.retrieved > retrieved) retrieved = l.retrieved;
    }
  }
  return { bands, sources: shops.size ? { shops: [...shops].sort(), retrieved } : null };
}
