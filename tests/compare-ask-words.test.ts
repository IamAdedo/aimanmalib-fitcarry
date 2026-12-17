// ADR 0062. Compare says why the panels' need differs between quotes (the battery's round trip, read from the engine), and
// Ask FitCarry answers write big numbers with thousands separators and call the calculator FitCarry, not "the engine".
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import check from "@config/check.json";
import rules from "@config/rules.json";
import { compareSamples, compareSides, compareStart, needWhy, samplesToCompare, type Side } from "@/check/compare";
import { loadCatalog } from "@/check/load-catalog";
import { groupThousands, plainNames, polishAnswer } from "@/ai/answer-polish";
import { collectNumbers, numbersAreGrounded } from "@/ai/guard";

const catalog = loadCatalog();
const en = JSON.parse(readFileSync(join(__dirname, "../messages/en.json"), "utf8"));
const ms = JSON.parse(readFileSync(join(__dirname, "../messages/ms.json"), "utf8"));
const rt = rules.battery.roundTripEfficiency as Record<string, number>;

describe("Compare: why the panels' need differs", () => {
  const madeUp = compareSides(compareSamples(samplesToCompare(check.compare.samples.join(","), catalog.samples))!, catalog)!;

  it("reads each quote's round trip from the engine, which divides the night's use by it", () => {
    for (const s of madeUp) {
      const e = s.result.energy;
      expect(Object.values(rt)).toContain(e.roundTrip);
      expect(e.needKwh).toBeCloseTo(e.dayKwh + e.nightKwh / e.roundTrip, 9);
    }
  });

  it("gives one share per quote when the needs and the batteries differ", () => {
    const needs = madeUp.map((s) => s.result.checks.panelsWorstMonth.values.needKwh as number);
    const shares = new Set(madeUp.map((s) => s.result.energy.roundTrip));
    const why = needWhy(madeUp);
    if (shares.size > 1 && new Set(needs.map((n) => Math.round(n * 10))).size > 1) {
      expect(why).toEqual(madeUp.map((s) => ({ n: s.n, pct: Math.round(s.result.energy.roundTrip * 100) })));
    } else expect(why).toBeNull();
  });

  it("says nothing when every quote has the same battery type", () => {
    const pair = compareStart(catalog.realPairs[0]!.id, catalog)!;
    const sides = compareSides(pair, catalog)!;
    const same = sides.map((s) => ({ ...s, result: { ...s.result, energy: { ...s.result.energy, roundTrip: rt.lifepo4! } } }));
    expect(needWhy(same)).toBeNull();
  });

  it("names lead-acid against lithium: about 80% and 95% come back, from config/rules.json", () => {
    const [a] = madeUp as [Side];
    const at = (share: number, need: number): Side => ({
      ...a,
      result: {
        ...a.result,
        energy: { ...a.result.energy, roundTrip: share },
        checks: { ...a.result.checks, panelsWorstMonth: { ...a.result.checks.panelsWorstMonth, values: { ...a.result.checks.panelsWorstMonth.values, needKwh: need } } },
      },
    });
    const lead = at(rt.lead_acid!, 10.66);
    const lithium = { ...at(rt.lifepo4!, 9.74), n: 2 };
    expect(needWhy([lead, lithium])).toEqual([
      { n: 1, pct: Math.round(rt.lead_acid! * 100) },
      { n: 2, pct: Math.round(rt.lifepo4! * 100) },
    ]);
    // Same need as shown (one decimal): no sentence, even with different batteries.
    expect(needWhy([lead, { ...at(rt.lifepo4!, 10.68), n: 2 }])).toBeNull();
  });

  it("has the sentence in English and Malay with the same placeholders", () => {
    for (const m of [en, ms]) {
      expect(m.compare.needWhy).toContain("{list}");
      expect(m.compare.giveBack).toContain("{n}");
      expect(m.compare.giveBack).toContain("{pct}");
    }
  });
});

describe("Ask FitCarry: how the answer is written", () => {
  it("groups whole numbers of 1,000 or more", () => {
    expect(groupThousands("It costs ₦2160000 more.", "en")).toBe("It costs ₦2,160,000 more.");
    expect(groupThousands("It gives 4000 W against 1610 W.", "en")).toBe("It gives 4,000 W against 1,610 W.");
    expect(groupThousands("Kos ₦600000.", "ms")).toBe("Kos ₦600,000.");
    expect(groupThousands("Di peak load go be 1610W.", "pcm")).toBe("Di peak load go be 1,610W.");
  });

  it("leaves numbers that are already grouped, decimals, small numbers and bare years alone", () => {
    const kept = "₦1,080,000 extra, 15.88 kWh, 999 W, 12 hours, since 2025, 0.1234";
    expect(groupThousands(kept, "en")).toBe(kept);
    expect(groupThousands("a 2000 W inverter", "en")).toBe("a 2,000 W inverter");
  });

  it("calls the calculator FitCarry in every language it is listed for", () => {
    expect(plainNames("The engine still says don't pay yet. The engine's fix grows.", "en")).toBe("FitCarry still says don't pay yet. FitCarry's fix grows.");
    expect(plainNames("Di engine say make you add 9 more panels.", "pcm")).toBe("FitCarry say make you add 9 more panels.");
    expect(plainNames("Menurut enjin itu, bateri gagal.", "ms")).toBe("Menurut FitCarry, bateri gagal.");
    expect(plainNames("An engine-room word stays: engineer.", "en")).toBe("An engine-room word stays: engineer.");
  });

  it("keeps every frozen live answer grounded after polishing, and removes 'the engine' from them", () => {
    for (const [file, locale] of [["live-2026-12-14.json", "en"], ["live-2026-12-17-pcm.json", "pcm"]] as const) {
      const record = JSON.parse(readFileSync(join(__dirname, "../eval/ask", file), "utf8")) as {
        questions: { answer: string; question: string; state: unknown; tools: unknown }[];
      };
      for (const q of record.questions) {
        const sources = collectNumbers([q.state, q.question, q.tools]);
        const shown = polishAnswer(q.answer, locale);
        expect(numbersAreGrounded(shown, sources)).toBe(true);
        expect(shown).not.toMatch(/\b(the|di) engine\b/i);
        expect(shown).not.toMatch(/(?<![\d.,])\d{5,}(?![\d.,])/);
        // A made-up grouped figure is still caught by the guard.
        expect(numbersAreGrounded(`${shown} It would cost ₦9,876,543.`, sources)).toBe(false);
      }
    }
  });

  it("is what the server sends: askQuestion polishes the answer, model's or template", () => {
    const src = readFileSync(join(__dirname, "../src/ai/ask.ts"), "utf8");
    expect(src).toMatch(/answer: polishAnswer\(grounded \? answer : template\(ctx\.locale, last\), ctx\.locale\)/);
  });
});
