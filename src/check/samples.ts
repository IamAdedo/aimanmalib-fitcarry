// Made-up quotes that open straight on the results page ("Try a made-up quote"). The quotes live in data/samples/<id>.json,
// the list and its order in config/check.json, and the button text in messages/*.json under samples.<id>.
import type { Category, Grid, Verdict } from "@/engine";
import { newKey, type Draft, type FuelAnswer, type ItemRow, type LoadRow } from "./draft";

export interface Sample {
  id: string;
  madeUp: true;
  /** The answer this quote is meant to show; tests/samples.test.ts runs the engine and checks it. */
  verdict: Verdict;
  cityId: string;
  nightHours: number;
  grid: Grid;
  fuel: FuelAnswer;
  presetId: string | null;
  quoteTotal: number | null;
  items: Omit<ItemRow, "key">[];
  loads: LoadRow[];
}

const CATEGORIES: readonly Category[] = ["inverter", "battery", "panel", "protection", "other"];

/** Accepts a parsed sample file only when it has the shape the form needs; anything else is left out. */
export function asSample(value: unknown, id: string): Sample | null {
  if (!value || typeof value !== "object") return null;
  const s = value as Partial<Sample>;
  const ok =
    s.id === id &&
    s.madeUp === true &&
    typeof s.verdict === "string" &&
    typeof s.cityId === "string" &&
    typeof s.nightHours === "number" &&
    typeof s.grid === "string" &&
    !!s.fuel &&
    Array.isArray(s.items) &&
    s.items.every((i) => !!i && CATEGORIES.includes(i.category)) &&
    Array.isArray(s.loads) &&
    s.loads.every((l) => !!l && typeof l.id === "string" && typeof l.qty === "number");
  return ok ? (s as Sample) : null;
}

/** The form filled in with a sample; every line gets a fresh key so the buyer can edit or remove it. */
export function sampleDraft(sample: Sample): Draft {
  return {
    version: 1,
    sampleId: sample.id,
    items: sample.items.map((i) => ({ ...i, key: newKey(i.category) })),
    quoteTotal: sample.quoteTotal,
    loads: sample.loads.map((l) => ({ ...l })),
    presetId: sample.presetId,
    cityId: sample.cityId,
    nightHours: sample.nightHours,
    grid: sample.grid,
    fuel: { ...sample.fuel },
  };
}
