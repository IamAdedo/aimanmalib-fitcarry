// Server only. The five public quotes typed in by hand (data/real-quotes/*.json) and the draft the engine runs on for
// each. Shared by /about and by the tests that bind README rows, the reader report and the write-up to the answers.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Grid } from "@/engine";
import { newKey, type Draft, type FuelAnswer, type ItemRow, type LoadRow } from "./draft";

export interface RealQuote {
  id: string;
  source: { url: string; site: string; posted: string; by: "buyer" | "installer" };
  seen: string;
  quote: string;
  assumed: string[];
  /** The same list in other languages, line for line (the landing cards show it in the visitor's language). */
  assumedIn?: Partial<Record<string, string[]>>;
  cityId: string;
  nightHours: number;
  grid: Grid;
  fuel: FuelAnswer;
  presetId: string | null;
  quoteTotal: number | null;
  items: Omit<ItemRow, "key">[];
  loads: LoadRow[];
}

export const realQuoteDir = join(process.cwd(), "data", "real-quotes");

export const realQuoteFiles = (): string[] =>
  readdirSync(realQuoteDir).filter((f) => f.endsWith(".json")).sort();

export const loadRealQuotes = (): RealQuote[] =>
  realQuoteFiles().map((f) => JSON.parse(readFileSync(join(realQuoteDir, f), "utf8")) as RealQuote);

/** Draft for a typed quote; pass `items`/`quoteTotal` to run the same house and city on other quote lines. */
export function realQuoteDraft(
  q: Pick<RealQuote, "loads" | "presetId" | "cityId" | "nightHours" | "grid" | "fuel">,
  items: Omit<ItemRow, "key">[],
  quoteTotal: number | null,
): Draft {
  return {
    version: 1,
    items: items.map((i) => ({ ...i, key: newKey(i.category) })),
    quoteTotal,
    loads: q.loads.map((l) => ({ ...l })),
    presetId: q.presetId,
    cityId: q.cityId,
    nightHours: q.nightHours,
    grid: q.grid,
    fuel: q.fuel,
  };
}
