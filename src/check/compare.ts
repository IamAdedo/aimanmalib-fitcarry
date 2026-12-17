// Compare quotes: two or three quotes for the same home (config/check.json "compare"). The form (Draft) always holds the
// quote being worked on; this set holds the lines of the others, so the appliances, city, nights and fuel exist once and
// every quote is checked against the same home. Pure, so it is unit-tested.
import checkConfig from "@config/check.json";
import { quoteTotal, runCheck, type CheckId, type EngineResult, type Verdict } from "@/engine";
import type { Catalog } from "./catalog";
import { isBlankItem, newKey, toEngineInput, type Draft } from "./draft";
import { pairQuoteOf, realIdOf, type PairQuote, type RealPair } from "./pairs";
import { sampleDraft, type Sample } from "./samples";

export const compareConfig = checkConfig.compare;

/** What belongs to one quote; everything else in the form belongs to the home. */
export type QuoteLines = Pick<Draft, "items" | "quoteTotal" | "sampleId" | "realId">;

export interface CompareSet {
  version: 1;
  quotes: QuoteLines[];
  /** The quote the form holds now; its entry in `quotes` is out of date until another one is opened. */
  active: number;
}

/** The form and the set always change together. A null set means one quote: nothing to compare. */
export interface Working {
  draft: Draft;
  set: CompareSet | null;
}

const linesOf = ({ items, quoteTotal: total, sampleId, realId }: QuoteLines): QuoteLines => ({
  items,
  quoteTotal: total,
  ...(sampleId ? { sampleId } : {}),
  ...(realId ? { realId } : {}),
});

function withLines(draft: Draft, lines: QuoteLines): Draft {
  const { sampleId: _old, realId: _oldReal, ...home } = draft;
  void _old;
  void _oldReal;
  return { ...home, ...linesOf(lines) };
}

/** Every quote in order, with the one in the form up to date. */
export function quotesOf({ draft, set }: Working): QuoteLines[] {
  return set ? set.quotes.map((q, i) => (i === set.active ? linesOf(draft) : q)) : [linesOf(draft)];
}

/** Adds a quote after the others and opens it in the form. */
export function addQuote(now: Working, lines: QuoteLines, max = compareConfig.max): Working {
  const quotes = quotesOf(now);
  if (quotes.length >= max) return now;
  return { draft: withLines(now.draft, lines), set: { version: 1, quotes: [...quotes, linesOf(lines)], active: quotes.length } };
}

export function openQuote(now: Working, index: number): Working {
  const quotes = quotesOf(now);
  const lines = quotes[index];
  return now.set && lines ? { draft: withLines(now.draft, lines), set: { version: 1, quotes, active: index } } : now;
}

/** Takes a quote out; with one left the form holds it and there is no set. */
export function dropQuote(now: Working, index: number): Working {
  if (!now.set) return now;
  const quotes = quotesOf(now).filter((_, i) => i !== index);
  const active = Math.min(now.set.active > index ? now.set.active - 1 : now.set.active, quotes.length - 1);
  const draft = withLines(now.draft, quotes[active] as QuoteLines);
  return { draft, set: quotes.length > 1 ? { version: 1, quotes, active } : null };
}

/** The samples an address asks for (`?compare=a,b`): known ones, once each, up to the limit; none when fewer than two. */
export function samplesToCompare(param: string | null, samples: readonly Sample[], max = compareConfig.max): Sample[] {
  const ids = [...new Set((param ?? "").split(","))];
  const found = ids.map((id) => samples.find((s) => s.id === id)).filter((s): s is Sample => s !== undefined).slice(0, max);
  return found.length > 1 ? found : [];
}

/** Made-up quotes side by side, all for the first one's home. */
export function compareSamples(samples: readonly Sample[]): Working | null {
  const [first, ...rest] = samples;
  if (!first || rest.length === 0) return null;
  const start: Working = { draft: sampleDraft(first), set: null };
  return openQuote(rest.reduce((now, s) => addQuote(now, sampleDraft(s)), start), 0);
}

/** A real pair side by side (ADR 0059): every quote on the first quote's home, each marked with where it came from. */
export function comparePair(pair: RealPair): Working | null {
  const lines = pair.quotes.map((q, i): QuoteLines => ({
    items: q.items.map((item) => ({ ...item, key: newKey(item.category) })),
    quoteTotal: q.quoteTotal,
    realId: realIdOf(pair, i),
  }));
  const [first, ...rest] = lines;
  if (!first || rest.length === 0) return null;
  const draft: Draft = { version: 1, ...first, ...pair.home, loads: pair.home.loads.map((l) => ({ ...l })), fuel: { ...pair.home.fuel } };
  return openQuote(rest.reduce((now, l) => addQuote(now, l), { draft, set: null } as Working), 0);
}

/** What `?compare=` opens: a real pair named by its id, else made-up samples by theirs; null when it names nothing comparable. */
export function compareStart(param: string | null, catalog: Pick<Catalog, "samples" | "realPairs">): Working | null {
  if (param === null) return null;
  const pair = catalog.realPairs.find((p) => p.id === param);
  return pair ? comparePair(pair) : compareSamples(samplesToCompare(param, catalog.samples));
}

/** True while the form's home is still the one the sample was written for (its spoken result names that home's numbers). */
export function atSampleHome(draft: Draft, sample: Sample): boolean {
  const home = (d: Draft | Sample) => JSON.stringify([d.cityId, d.nightHours, d.grid, d.fuel, d.loads]);
  return home(draft) === home(sample);
}

/** Accepts a set read back from the tab only when it has the shape above. */
export function asCompareSet(value: unknown): CompareSet | null {
  if (!value || typeof value !== "object") return null;
  const s = value as Partial<CompareSet>;
  const ok =
    s.version === 1 &&
    Array.isArray(s.quotes) &&
    s.quotes.length > 1 &&
    s.quotes.every((q) => !!q && Array.isArray(q.items)) &&
    Number.isInteger(s.active) &&
    s.quotes[s.active as number] !== undefined;
  return ok ? (s as CompareSet) : null;
}

/** The checks a size change can put right, and the ones where the fix needs the battery count. */
const SIZED: readonly CheckId[] = ["carry", "surge", "nightBattery", "panelsWorstMonth"];

export interface AfterFix {
  /** "none": big enough as quoted. "known": the added parts are all priced. "unknown": a part has no price, or a size is not stated. */
  kind: "none" | "known" | "unknown";
  total: number | null;
}

/** What the quote costs once it is big enough for this home, at its own prices for more of its own parts. */
export function afterFix(result: EngineResult, total: number | null): AfterFix {
  const { inverter, battery, panels } = result.fix;
  const unread = SIZED.some((id) => result.checks[id].status === "check") || result.checks.voltage.status === "check";
  const short = (id: CheckId) => ["tight", "fail"].includes(result.checks[id].status);
  const needsBattery = short("nightBattery") || short("voltage");
  const needsPanels = short("panelsWorstMonth");
  const needsInverter = short("carry") || short("surge");
  if (unread) return { kind: "unknown", total: null };
  if (!needsBattery && !needsPanels && !needsInverter) return { kind: "none", total };
  // The quote never prices a larger inverter, so that change has no cost of its own to add.
  const added = [needsBattery ? (battery?.sameType?.addedCost ?? null) : 0, needsPanels ? (panels?.addedCost ?? null) : 0];
  if (needsInverter || inverter || total === null || added.includes(null)) return { kind: "unknown", total: null };
  return { kind: "known", total: added.reduce<number>((sum, n) => sum + (n ?? 0), total) };
}

export interface Side {
  /** Position, counted from 1 as the page names it. */
  n: number;
  madeUp: boolean;
  /** The public page a real quote came from (ADR 0059); null for the buyer's own quotes and made-up ones. */
  real: PairQuote | null;
  result: EngineResult;
  total: number | null;
  afterFix: AfterFix;
}

/** Runs the same engine on every quote against the one home. Null while any quote is still empty. */
export function compareSides(now: Working, catalog: Catalog): Side[] | null {
  const quotes = quotesOf(now);
  if (quotes.length < 2 || quotes.some((q) => q.items.every(isBlankItem))) return null;
  return quotes.map((lines, i) => {
    const input = toEngineInput(withLines(now.draft, lines), catalog);
    const result = runCheck(input);
    const total = quoteTotal(input.items, input.quoteTotal);
    const real = pairQuoteOf(lines.realId, catalog.realPairs);
    return { n: i + 1, madeUp: lines.sampleId !== undefined, real, result, total, afterFix: afterFix(result, total) };
  });
}

const RANK: Record<Verdict, number> = { looks_right: 0, check_before_you_pay: 1, dont_pay_yet: 2 };

const cheapest = (sides: readonly Side[]): Side | null =>
  sides.every((s) => s.total !== null) ? sides.reduce((low, s) => ((s.total as number) < (low.total as number) ? s : low)) : null;

export type Standing =
  /** Every quote falls short. */
  | { kind: "none_ready" }
  /** Several share the best answer; `low` is the cheaper of them when all their totals are known. */
  | { kind: "level"; sides: Side[]; low: Side | null }
  /** One quote has a better answer than the rest; `rival` is the cheapest other one and `gap` how much more the best costs. */
  | { kind: "best"; side: Side; rival: Side | null; gap: number | null };

/** The answer decides, never the price: a cheaper quote that falls short does not win. */
export function standing(sides: readonly Side[]): Standing {
  const top = Math.min(...sides.map((s) => RANK[s.result.verdict]));
  if (top === RANK.dont_pay_yet) return { kind: "none_ready" };
  const best = sides.filter((s) => RANK[s.result.verdict] === top);
  if (best.length > 1) return { kind: "level", sides: best, low: cheapest(best) };
  const side = best[0] as Side;
  const rival = cheapest(sides.filter((s) => s !== side));
  return { kind: "best", side, rival, gap: rival && side.total !== null ? side.total - (rival.total as number) : null };
}

/** For the checks that weigh what the quote gives against what the home needs: the two parameter names in the engine's values. */
const MEASURED: Partial<Record<string, { check: CheckId; have: string; need: string }>> = {
  carry: { check: "carry", have: "inverterWatts", need: "peakWatts" },
  surge: { check: "surge", have: "capacityWatts", need: "surgeWatts" },
  nightBattery: { check: "nightBattery", have: "hours", need: "nightHours" },
  panels: { check: "panelsWorstMonth", have: "pvKwh", need: "needKwh" },
};

export interface Measure {
  check: CheckId;
  have: string;
  need: string;
  /** Share of the bar to fill, 0..1; the need sits at 1/barFull on every bar, so bars line up across quotes. */
  fill: number;
}

/** The bar for a card, or null when the card has no such pair or the quote does not state it. */
export function measureOf(cardId: string, result: EngineResult, barFull = compareConfig.barFull): Measure | null {
  const m = MEASURED[cardId];
  if (!m) return null;
  const have = result.checks[m.check].values[m.have];
  const need = result.checks[m.check].values[m.need];
  if (typeof have !== "number" || typeof need !== "number" || need <= 0) return null;
  return { ...m, fill: Math.max(0, Math.min(1, have / need / barFull)) };
}

/** One quote's share of stored energy that comes back, as a whole percentage, for the line under the panels check. */
export interface GiveBack {
  n: number;
  pct: number;
}

/**
 * Why the panels' need is not the same for every quote: the night's use goes through the battery, and the share that comes
 * back depends on its type (ADR 0062). Null unless the needs differ as shown (one decimal) and the batteries' shares differ.
 */
export function needWhy(sides: readonly Side[]): GiveBack[] | null {
  const shown = (s: Side) => {
    const need = s.result.checks.panelsWorstMonth.values.needKwh;
    return typeof need === "number" ? Math.round(need * 10) : null;
  };
  const needs = new Set(sides.map(shown));
  const backs = sides.map((s) => ({ n: s.n, pct: Math.round(s.result.energy.roundTrip * 100) }));
  if (needs.has(null) || needs.size < 2 || new Set(backs.map((b) => b.pct)).size < 2) return null;
  return backs;
}
