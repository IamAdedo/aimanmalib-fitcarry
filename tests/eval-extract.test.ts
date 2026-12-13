// Extraction eval (PRD 5.4, H2) with a fake model client: the golden set's shape, the documents drawn from it, and the
// scorer (a perfect reading scores 100 %, one changed field scores less). No API call is made.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { openDb } from "@/ai/db";
import type { ReaderClient } from "@/ai/extract";
import { readingSchema, type Reading } from "@/ai/reading";
import extractSchema from "@config/extract-schema.json";
import { docFileName, extractEval, loadSources, resolveCases, type GoldenCase, type Truth } from "../eval/extract/golden";
import { invoiceHtml, handwrittenHtml, whatsappText } from "../eval/extract/templates";
import { alignSinglePrice, scoreReading, totals } from "../eval/extract/score";
import { report, runEval } from "../eval/extract/run";
import { buildManifest, readManifest } from "../eval/extract/manifest";

const root = join(__dirname, "..");
const cases = resolveCases(loadSources(root));
const now = new Date("2026-12-14T10:00:00Z");
const specKeys = Object.keys(extractSchema.schema.properties.items.items.properties.spec.properties);

/** The reading a perfect reader returns for a truth: every schema field filled, unknowns null. */
function perfect(truth: Truth): Reading {
  return readingSchema.parse({
    currency: truth.currency,
    items: truth.items.map((t) => ({
      ...t,
      spec: Object.fromEntries(specKeys.map((k) => [k, (t.spec as Record<string, unknown>)[k] ?? null])),
      confidence: "high",
      source_text: t.description,
    })),
    quote_total: truth.quote_total,
    vat_included: truth.vat_included,
    unreadable: [],
  });
}

function fakeClient(answer: (system: string, block: unknown) => Reading) {
  let calls = 0;
  const client: ReaderClient = {
    beta: {
      messages: {
        stream(params) {
          calls++;
          const first = params.messages[0]!.content as unknown[];
          const text = JSON.stringify(answer(String(params.system), first[0]));
          const message = {
            id: "msg_eval",
            type: "message",
            role: "assistant",
            model: params.model,
            content: [{ type: "text", text, citations: null }],
            stop_reason: "end_turn",
            stop_sequence: null,
            stop_details: null,
            usage: { input_tokens: 2000, output_tokens: 600, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, iterations: null },
          } as unknown as Anthropic.Beta.Messages.BetaMessage;
          return { finalMessage: async () => message };
        },
      },
    },
  };
  return { client, calls: () => calls };
}

/** Answers the n-th request with the perfect reading of the n-th golden case: runEval reads the cases in that order. */
function inOrder(change?: (r: Reading, c: GoldenCase) => Reading) {
  let n = 0;
  return fakeClient(() => {
    const c = cases[n++]!;
    const r = perfect(c.truth);
    return change ? change(r, c) : r;
  });
}

describe("golden set", () => {
  it("has at least 8 documents, each drawn and on disk", () => {
    expect(cases.length).toBeGreaterThanOrEqual(8);
    for (const c of cases) expect(existsSync(join(root, extractEval.docsDir, docFileName(c))), c.id).toBe(true);
  });

  it("covers a photo, a handwritten note, a chat text, a two-page PDF with VAT and a 48V tubular bank", () => {
    const formats = cases.map((c) => c.source.render.format);
    expect(formats).toEqual(expect.arrayContaining(["png", "pdf", "photo", "text"]));
    expect(cases.some((c) => c.source.render.format !== "photo" && c.drawn.render.template === "handwritten")).toBe(true);
    expect(cases.some((c) => c.drawn.vat && c.truth.vat_included === true)).toBe(true);
    expect(cases.some((c) => c.truth.items.some((i) => i.category === "battery" && i.spec.chemistry === "tubular" && i.quantity === 4))).toBe(true);
  });

  it("truth is a valid reading and its totals add up", () => {
    for (const c of cases) {
      expect(() => perfect(c.truth), c.id).not.toThrow();
      for (const i of c.truth.items) {
        if (i.quantity !== null && i.unit_price !== null && i.line_total !== null) expect(i.line_total, `${c.id} ${i.description}`).toBeCloseTo(i.quantity * i.unit_price, 2);
      }
      const lines = c.truth.items.reduce((s, i) => s + (i.line_total ?? (i.quantity ?? 0) * (i.unit_price ?? 0)), 0);
      expect(c.truth.quote_total, c.id).toBeCloseTo(lines + (c.drawn.vat?.amount ?? 0), 2);
    }
  });

  /** The text a case's document is drawn from (photos share their base's text). */
  const drawnText = (c: GoldenCase) => {
    const t = c.drawn.render.template;
    const doc = t === "whatsapp" ? whatsappText(c.drawn) : t === "handwritten" ? handwrittenHtml(root, c.drawn) : invoiceHtml(root, c.drawn);
    return doc.replace(/url\(data:[^)]*\)/g, "");
  };
  const printedAs = (c: GoldenCase, n: number) => (c.drawn.render.template === "whatsapp" ? `${n / 1000}k` : n.toLocaleString("en-NG"));

  /** How often a number is printed as a whole number (not as part of a longer one such as 1,155,000). */
  const timesPrinted = (text: string, token: string) =>
    text.match(new RegExp(`(^|[^\\d,.])${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d,]|\\.\\d)`, "g"))?.length ?? 0;

  it("every number in a truth (unit price and line total) is printed on its document", () => {
    for (const c of cases) {
      const text = drawnText(c);
      // A number used by two fields (a one-unit line's price and total) must be printed twice, not once.
      const needed = new Map<string, number>();
      for (const i of c.truth.items) {
        for (const n of [i.unit_price, i.line_total]) if (n !== null) needed.set(printedAs(c, n), (needed.get(printedAs(c, n)) ?? 0) + 1);
      }
      for (const [token, times] of needed) expect(timesPrinted(text, token), `${c.id} ${token}`).toBeGreaterThanOrEqual(times);
      expect(text, c.id).toContain(c.truth.quote_total!.toLocaleString("en-NG"));
    }
  });

  it("a line with one written price has one price in its truth (the prompt says leave the other null)", () => {
    const hw = cases.find((c) => c.id === "handwritten")!;
    const text = drawnText(hw);
    for (const i of hw.truth.items) {
      const shown = i.line_total !== null && text.includes(`= ${i.line_total.toLocaleString("en-NG")}`);
      expect(shown, `handwritten ${i.description}`).toBe(i.line_total !== null);
    }
    for (const c of cases.filter((x) => x.drawn.render.template !== "invoice")) {
      for (const i of c.truth.items.filter((x) => x.quantity === 1)) expect([i.unit_price, i.line_total].filter((n) => n !== null), `${c.id} ${i.description}`).toHaveLength(1);
    }
  });

  it("each committed document matches the manifest written when it was drawn, and the manifest matches today's sources", () => {
    const stored = readManifest(root);
    const now = buildManifest(root, cases);
    expect(Object.keys(stored).sort()).toEqual(Object.keys(now).sort());
    for (const c of cases) {
      expect(stored[c.id]!.source, `${c.id}: a source, layout or drawing file changed; run npm run eval:render`).toBe(now[c.id]!.source);
      expect(stored[c.id]!.doc, `${c.id}: the document is not the one the last render wrote`).toBe(now[c.id]!.doc);
    }
  });
});

describe("scorer", () => {
  const b = cases.find((c) => c.id === "b")!;

  it("a perfect reading scores 100 % on main fields and core lines", () => {
    const s = scoreReading(b.truth, perfect(b.truth));
    expect(s.fields.correct).toBe(s.fields.total);
    expect(s.core).toEqual({ total: 3, correct: 3 });
    expect(s.misses).toEqual([]);
  });

  it("one changed field scores below 100 % and is named", () => {
    const r = perfect(b.truth);
    r.items[1]!.spec.ah = 200;
    const s = scoreReading(b.truth, r);
    expect(s.fields.correct).toBe(s.fields.total - 1);
    expect(s.misses).toEqual([{ line: 2, field: "spec.ah", expected: 100, got: 200 }]);
  });

  it("a wrong battery count fails the core check", () => {
    const r = perfect(b.truth);
    r.items[1]!.quantity = 4;
    expect(scoreReading(b.truth, r).core.correct).toBe(2);
  });

  it("a value read where the document has none is a guess, not a point", () => {
    const r = perfect(b.truth);
    r.items[3]!.unit_price = 15000;
    const s = scoreReading(b.truth, r);
    expect(s.fields.correct).toBe(s.fields.total);
    expect(s.guesses).toHaveLength(1);
  });

  it("order of lines does not matter; a missing line costs all its fields; a wrong category still pairs by numbers", () => {
    const r = perfect(b.truth);
    r.items.reverse();
    expect(scoreReading(b.truth, r).misses).toEqual([]);
    const dropped = perfect(b.truth);
    dropped.items.splice(2, 1);
    const sd = scoreReading(b.truth, dropped);
    expect(sd.misses.filter((m) => m.line === 3).length).toBe(sd.fields.total - sd.fields.correct);
    const recat = perfect(b.truth);
    recat.items[10]!.category = "other";
    expect(scoreReading(b.truth, recat).misses).toEqual([{ line: 11, field: "category", expected: "labour", got: "other" }]);
  });

  it("a one-unit line with a single written price counts in either price field, but not twice", () => {
    const wa = cases.find((c) => c.id === "whatsapp")!;
    const r = perfect(wa.truth);
    r.items[0] = { ...r.items[0]!, unit_price: null, line_total: 520000 };
    expect(scoreReading(wa.truth, r).misses).toEqual([]);
    const both = perfect(wa.truth);
    both.items[0] = { ...both.items[0]!, line_total: 520000 };
    expect(scoreReading(wa.truth, both).guesses).toEqual([{ line: 1, field: "line_total", expected: null, got: 520000 }]);
    const multi = wa.truth.items[1]!;
    const read = { ...perfect(wa.truth).items[1]!, unit_price: null, line_total: 360000 };
    expect(alignSinglePrice(multi, read)).toBe(read);
  });

  it("no reading scores 0 % and misses the target", () => {
    const t = totals([scoreReading(b.truth, null)]);
    expect(t).toEqual({ fields: 0, core: 0, meetsTarget: false });
  });
});

// Preparing the photo and PNG documents (sharp) is slow on a busy machine.
describe("runEval with a fake client", { timeout: 60_000 }, () => {
  it("perfect answers give 100 %, meet the target, cost is summed and the report shows it", async () => {
    const fake = inOrder();
    const run = await runEval({ root, client: fake.client, db: openDb(":memory:"), now });
    expect(fake.calls()).toBe(cases.length);
    expect(run.cases.every((c) => c.result.ok)).toBe(true);
    expect(run.totals).toEqual({ fields: 1, core: 1, meetsTarget: true });
    expect(run.usd).toBeGreaterThan(0);
    const md = report(run, { now, note: "fake client" });
    expect(md).toContain("**100.0%**");
    expect(md).toContain("Meets the target: yes");
  });

  it("one mutated field in one document drops the score below 100 % and the report names it", async () => {
    const fake = inOrder((r, c) => {
      if (c.id === "tubular-48v") r.items[1]!.spec.ah = 200;
      return r;
    });
    const run = await runEval({ root, client: fake.client, db: openDb(":memory:"), now });
    expect(run.totals.fields).toBeLessThan(1);
    expect(report(run, { now })).toContain("tubular-48v, line 2, spec.ah: expected 220, read 200 (wrong)");
  });

  it("no key: every case fails as no_key and nothing is scored right", async () => {
    const run = await runEval({ root, client: null, db: openDb(":memory:"), now });
    expect(run.cases.every((c) => !c.result.ok && c.result.reason === "no_key")).toBe(true);
    expect(run.totals.meetsTarget).toBe(false);
  });
});
