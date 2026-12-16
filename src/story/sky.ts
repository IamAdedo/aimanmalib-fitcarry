// The sky on /how-it-works: each city of data/cities.json is a sun at its real place, sized by the sunshine of its
// dullest month (NASA POWER, data/irradiance). Pure geometry, so the page and the tests share it.
import citiesData from "@data/cities.json";
import type { City } from "@/check/catalog";
import { extremes } from "@/landing/facts";

export const SKY = { width: 720, height: 660, pad: 48, minRadius: 5, maxRadius: 17 } as const;

export interface SkyCity {
  id: string;
  name: string;
  x: number;
  y: number;
  r: number;
  /** Peak sun hours in the dullest month, and that month (0-11). */
  hours: number;
  month: number;
}

export interface Sky {
  cities: SkyCity[];
  dullest: SkyCity;
  brightest: SkyCity;
}

export function buildSky(cities: readonly City[]): Sky {
  const coords = new Map(citiesData.cities.map((c) => [c.id, c]));
  const known = cities.flatMap((c) => {
    const at = coords.get(c.id);
    const month = extremes(c.psh).low;
    return at ? [{ id: c.id, name: c.name, lat: at.lat, lon: at.lon, month, hours: c.psh[month] ?? 0 }] : [];
  });
  if (!known.length) throw new Error("sky: no city has coordinates");
  const span = (values: number[]) => ({ min: Math.min(...values), max: Math.max(...values) });
  const lat = span(known.map((c) => c.lat));
  const lon = span(known.map((c) => c.lon));
  const hours = span(known.map((c) => c.hours));
  // Near the equator a degree of latitude and of longitude are about the same length, so one scale serves both.
  const scale = Math.min((SKY.width - 2 * SKY.pad) / (lon.max - lon.min || 1), (SKY.height - 2 * SKY.pad) / (lat.max - lat.min || 1));
  const round = (n: number) => Math.round(n * 10) / 10;
  const placed = known.map(({ id, name, month, hours: h, ...at }) => ({
    id,
    name,
    month,
    hours: h,
    x: round(SKY.width / 2 + (at.lon - (lon.min + lon.max) / 2) * scale),
    y: round(SKY.height / 2 - (at.lat - (lat.min + lat.max) / 2) * scale),
    r: round(SKY.minRadius + ((h - hours.min) / (hours.max - hours.min || 1)) * (SKY.maxRadius - SKY.minRadius)),
  }));
  const ordered = [...placed].sort((a, b) => a.hours - b.hours || a.name.localeCompare(b.name));
  return { cities: ordered, dullest: ordered[0]!, brightest: ordered[ordered.length - 1]! };
}
