// Reads a pair file (data/real-pairs/<id>.json) into the shape Compare needs (src/check/pairs.ts). The first quote names a
// file in data/real-quotes/ ("from"), and its home is the pair's home; the others are typed into the pair file itself.
// Pure: the caller hands in the two readers, so tests run it on fixtures and src/check/load-catalog.ts on the disk.
import type { PairQuote, PairSource, RealPair } from "./pairs";
import type { RealQuote } from "./real-quotes";

type FileQuote = { label?: unknown; from?: unknown } & Partial<PairQuote>;

const isSource = (s: unknown): s is PairSource => {
  const v = s as Partial<PairSource> | null;
  return !!v && typeof v.url === "string" && v.url.startsWith("https://") && typeof v.site === "string" && typeof v.posted === "string";
};

const hasLines = (q: Partial<PairQuote>): boolean =>
  Array.isArray(q.items) && q.items.length > 0 && (q.quoteTotal === null || typeof q.quoteTotal === "number");

/** The pair, or null when the file, a quote or the first quote's home is missing or malformed; a bad pair is left out, not fatal. */
export function asRealPair(value: unknown, id: string, realQuote: (id: string) => RealQuote | null): RealPair | null {
  const file = value as { id?: unknown; quotes?: unknown } | null;
  if (!file || file.id !== id || !Array.isArray(file.quotes) || file.quotes.length < 2) return null;
  const [first, ...rest] = file.quotes as FileQuote[];
  const home = typeof first?.from === "string" ? realQuote(first.from) : null;
  if (!home || typeof first?.label !== "string") return null;
  const quotes: PairQuote[] = [{ label: first.label, source: home.source, quoteTotal: home.quoteTotal, items: home.items }];
  for (const q of rest) {
    if (typeof q?.label !== "string" || !isSource(q.source) || !hasLines(q)) return null;
    quotes.push({ label: q.label, source: q.source, quoteTotal: q.quoteTotal ?? null, items: q.items as PairQuote["items"] });
  }
  const { loads, presetId, cityId, nightHours, grid, fuel } = home;
  return { id, home: { loads, presetId, cityId, nightHours, grid, fuel }, quotes };
}
