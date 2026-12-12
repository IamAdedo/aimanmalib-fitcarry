// Server only. The number guard for Ask FitCarry (PRD 5.5): every number in an answer must come from the engine's tool
// results, the buyer's answers or the question. An answer with any other number is replaced by a fixed template.

const NUMBER = /\d[\d,]*(?:\.\d+)?/g;

/** Numbers as written in a text ("₦1,800,000" → 1800000, "5.1" → 5.1), with the decimals each was written with. */
export function numbersIn(text: string): { value: number; decimals: number }[] {
  const out: { value: number; decimals: number }[] = [];
  for (const match of text.matchAll(NUMBER)) {
    const raw = match[0].replace(/,(?=\d{3}(?:\D|$))/g, "").replace(/,/g, "");
    const value = Number(raw);
    if (!Number.isFinite(value)) continue;
    const dot = raw.indexOf(".");
    out.push({ value, decimals: dot < 0 ? 0 : raw.length - dot - 1 });
  }
  return out;
}

/** Every number found in a value (JSON numbers and numbers inside strings). */
export function collectNumbers(value: unknown, into: number[] = []): number[] {
  if (typeof value === "number" && Number.isFinite(value)) into.push(value);
  else if (typeof value === "string") for (const n of numbersIn(value)) into.push(n.value);
  else if (Array.isArray(value)) for (const v of value) collectNumbers(v, into);
  else if (value && typeof value === "object") for (const v of Object.values(value)) collectNumbers(v, into);
  return into;
}

/** Ways a source number may fairly be written: as is, in kilo or mega units, and a ratio (≤ 10) as a percentage. */
function variants(s: number): number[] {
  const out = [s, s / 1000, s * 1000, s / 1_000_000];
  if (Math.abs(s) <= 10) out.push(s * 100);
  return out;
}

/** True when every number in the answer is a source number, a rounding of one, or one rescaled (W↔kW, ratio↔%, ₦ millions). */
export function numbersAreGrounded(answer: string, sources: number[]): boolean {
  const pool = sources.flatMap(variants);
  return numbersIn(answer).every(({ value, decimals }) => {
    const half = 0.5 * 10 ** -decimals + 1e-9;
    return pool.some((p) => Math.abs(Math.abs(p) - value) <= half);
  });
}
