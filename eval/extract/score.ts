// Scores one reading against a golden truth (PRD 5.4, H2). Pure: no files, no network.
// A main field counts when the truth has a value. A value read where the document has none is a "guess" (the prompt says
// never guess); guesses and extra lines are reported next to the score, not inside it.
import type { Reading, ReadItem } from "../../src/ai/reading";
import { extractEval, type Truth, type TruthItem } from "./golden";

type Value = string | number | null;
export type Miss = { line: number; field: string; expected: Value; got: Value };
export type CaseScore = {
  fields: { total: number; correct: number };
  core: { total: number; correct: number };
  misses: Miss[];
  guesses: Miss[];
  extraLines: number;
};

const cfg = extractEval;

export function sameValue(expected: Value, got: Value, tolerance = cfg.numberTolerance): boolean {
  if (typeof expected === "number" && typeof got === "number") {
    return Math.abs(expected - got) <= tolerance * Math.max(Math.abs(expected), Math.abs(got));
  }
  return expected === got;
}

type FieldPair = { field: string; expected: Value; got: Value };

/** A one-unit line with a single price written ("Inverter - 520k") does not say whether that price is the unit price or
 * the line total, and the prompt only asks the reader to leave the unwritten one null. So for such a line the price
 * counts in either field: a reading with it in the other field is moved over before scoring. */
export function alignSinglePrice(truth: TruthItem, read: ReadItem): ReadItem {
  if (truth.quantity !== 1 || (truth.unit_price === null) === (truth.line_total === null)) return read;
  const [want, other] = truth.unit_price !== null ? (["unit_price", "line_total"] as const) : (["line_total", "unit_price"] as const);
  if (read[want] !== null || read[other] === null) return read;
  return { ...read, [want]: read[other], [other]: null };
}

function itemFields(truth: TruthItem, raw: ReadItem | undefined): FieldPair[] {
  const read = raw && alignSinglePrice(truth, raw);
  const pairs: FieldPair[] = [];
  for (const f of cfg.mainItemFields) {
    pairs.push({ field: f, expected: truth[f as keyof TruthItem] as Value, got: (read?.[f as keyof ReadItem] as Value) ?? null });
  }
  for (const f of cfg.mainSpecFields) {
    const key = f as keyof TruthItem["spec"];
    pairs.push({ field: `spec.${f}`, expected: truth.spec[key] ?? null, got: (read?.spec[key as keyof ReadItem["spec"]] as Value) ?? null });
  }
  return pairs;
}

const numericAgreement = (truth: TruthItem, read: ReadItem) =>
  itemFields(truth, read).filter((p) => p.field !== "category" && p.expected !== null && sameValue(p.expected, p.got)).length;

/** Pairs each truth line with a read line: same category first (best field agreement), then any leftover line that
 * agrees on at least one number (its category then counts as wrong). */
export function matchLines(truth: TruthItem[], read: ReadItem[]): (number | null)[] {
  const used = new Set<number>();
  const pick = (t: TruthItem, ok: (r: ReadItem) => boolean, minScore: number): number | null => {
    let best: number | null = null;
    let bestScore = minScore - 1;
    read.forEach((r, j) => {
      if (used.has(j) || !ok(r)) return;
      const s = numericAgreement(t, r);
      if (s > bestScore) [best, bestScore] = [j, s];
    });
    if (best !== null) used.add(best);
    return best;
  };
  const first = truth.map((t) => pick(t, (r) => r.category === t.category, 0));
  return first.map((m, i) => m ?? pick(truth[i]!, () => true, 1));
}

export function scoreReading(truth: Truth, reading: Reading | null): CaseScore {
  const items = reading?.items ?? [];
  const match = matchLines(truth.items, items);
  const score: CaseScore = { fields: { total: 0, correct: 0 }, core: { total: 0, correct: 0 }, misses: [], guesses: [], extraLines: 0 };
  const count = (line: number, p: FieldPair) => {
    if (p.expected === null) {
      if (p.got !== null) score.guesses.push({ line, ...p });
      return;
    }
    score.fields.total++;
    if (sameValue(p.expected, p.got)) score.fields.correct++;
    else score.misses.push({ line, ...p });
  };
  truth.items.forEach((t, i) => {
    const read = match[i] === null ? undefined : items[match[i]!];
    itemFields(t, read).forEach((p) => count(i + 1, p));
    if (cfg.coreCategories.includes(t.category)) {
      score.core.total++;
      if (read && read.category === t.category && sameValue(t.quantity, read.quantity)) score.core.correct++;
    }
  });
  for (const f of cfg.mainQuoteFields) {
    count(0, { field: f, expected: truth[f as keyof Truth] as Value, got: (reading?.[f as keyof Reading] as Value) ?? null });
  }
  score.extraLines = items.length - match.filter((m) => m !== null).length;
  return score;
}

export type Totals = { fields: number; core: number; meetsTarget: boolean };

export function totals(scores: CaseScore[]): Totals {
  const sum = (pick: (s: CaseScore) => { total: number; correct: number }) =>
    scores.reduce((acc, s) => ({ total: acc.total + pick(s).total, correct: acc.correct + pick(s).correct }), { total: 0, correct: 0 });
  const f = sum((s) => s.fields);
  const c = sum((s) => s.core);
  const fields = f.total ? f.correct / f.total : 0;
  const core = c.total ? c.correct / c.total : 0;
  return { fields, core, meetsTarget: fields >= cfg.targets.mainFields && core >= cfg.targets.coreCategoryAndQuantity };
}
