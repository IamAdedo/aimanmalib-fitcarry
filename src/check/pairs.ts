// Real pairs: two or more quotes posted in public by one seller, checked for one home in Compare (ADR 0059). The files
// live in data/real-pairs/, the list in config/check.json under compare.realPairs; src/check/real-pairs.ts reads them on
// the server. This module only holds the shape the page needs, so the browser bundle never reads the disk.
import type { Draft, ItemRow } from "./draft";

export interface PairSource {
  url: string;
  site: string;
  /** Year and month the page was posted, "YYYY-MM". */
  posted: string;
  by: "buyer" | "installer";
}

export interface PairQuote {
  /** Names the package in messages (compare.real.<label>), such as "smaller" or "bigger". */
  label: string;
  source: PairSource;
  quoteTotal: number | null;
  items: Omit<ItemRow, "key">[];
}

export interface RealPair {
  id: string;
  /** The home every quote in the pair is checked against: the first quote's own home. */
  home: Pick<Draft, "loads" | "presetId" | "cityId" | "nightHours" | "grid" | "fuel">;
  quotes: PairQuote[];
}

/** The `realId` a quote from a pair carries in the form: "<pair id>:<position from 0>". */
export const realIdOf = (pair: RealPair, index: number): string => `${pair.id}:${index}`;

/** The pair quote a `realId` names, or null when the id is unknown (a pair taken out of the config, say). */
export function pairQuoteOf(realId: string | undefined, pairs: readonly RealPair[]): PairQuote | null {
  if (!realId) return null;
  const at = realId.lastIndexOf(":");
  const pair = pairs.find((p) => p.id === realId.slice(0, at));
  return pair?.quotes[Number(realId.slice(at + 1))] ?? null;
}
