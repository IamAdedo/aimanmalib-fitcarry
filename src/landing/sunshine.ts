// "Data we use": every place the check has sunshine for, as one sun on a strip, placed by its yearly average (the mean of
// the twelve NASA POWER monthly figures the check reads, data/irradiance). Suns that would overlap stack upwards, so each
// place stays visible. The configured city (config/landing.json facts.city) is marked. Nothing here is typed by hand.
import type { Catalog } from "@/check/catalog";

export interface SunPlace {
  id: string;
  name: string;
  /** Yearly average, kWh per square metre a day. */
  mean: number;
}

export interface SunStripFacts {
  places: SunPlace[];
  low: SunPlace;
  high: SunPlace;
  marked: string;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Every city with twelve months of sunshine, dimmest first (ties keep the data file's order). */
export function sunStrip(catalog: Catalog, marked: string): SunStripFacts {
  const places = catalog.cities.map((c) => ({ id: c.id, name: c.name, mean: mean(c.psh) })).sort((a, b) => a.mean - b.mean);
  const low = places[0];
  const high = places[places.length - 1];
  if (!low || !high) throw new Error("sun strip: no cities with sunshine");
  return { places, low, high, marked };
}

/** The level (0 = on the line) of each sun, in the order given: the lowest level where no earlier sun sits within `gap`. */
export function stackLevels(xs: readonly number[], gap: number): number[] {
  const placed: { x: number; level: number }[] = [];
  return xs.map((x) => {
    let level = 0;
    while (placed.some((p) => p.level === level && Math.abs(p.x - x) < gap)) level += 1;
    placed.push({ x, level });
    return level;
  });
}
