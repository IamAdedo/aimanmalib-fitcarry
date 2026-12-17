// Real pairs (ADR 0059): two packages from one installer's public pages, checked for one home in Compare. These tests run
// the engine on the pair in data/real-pairs/, hold the typed-in package to the figures on its page, keep the pair apart
// from the five real quotes, and fail when README.md, README.ms.md or the write-up no longer says what the engine answers.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import checkConfig from "@config/check.json";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { compareSides, compareStart, standing } from "@/check/compare";
import { applyChange, noChange } from "@/check/change";
import { draftSchema } from "@/check/draft-schema";
import { loadCatalog, readRealPairs } from "@/check/load-catalog";
import { pairQuoteOf } from "@/check/pairs";
import { CARDS, toneOf, worst, type CardId } from "@/check/present";
import { asRealPair } from "@/check/real-pairs";
import { loadRealQuotes } from "@/check/real-quotes";

const root = join(__dirname, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const catalog = loadCatalog();
const pairDir = join(root, "data", "real-pairs");
const two = (n: number) => n.toFixed(2);
const naira = (n: number) => `₦${n.toLocaleString("en-US")}`;

describe("real pairs", () => {
  const files = readdirSync(pairDir).filter((f) => f.endsWith(".json"));

  it("loads every pair the config lists, and every pair file is listed", () => {
    expect(catalog.realPairs.map((p) => p.id)).toEqual(checkConfig.compare.realPairs);
    expect(files.map((f) => f.replace(/\.json$/, "")).sort()).toEqual([...checkConfig.compare.realPairs].sort());
  });

  it("keeps the five real quotes five: a pair is not one of them", () => {
    expect(loadRealQuotes()).toHaveLength(5);
    for (const f of files) expect(readdirSync(join(root, "data", "real-quotes"))).not.toContain(f);
  });

  it.each(files)("%s carries no phone number or e-mail address", (f) => {
    const raw = readFileSync(join(pairDir, f), "utf8");
    expect(raw).not.toMatch(/\+?234[\s-]?\d{3}/);
    expect(raw).not.toMatch(/\b0[789][01]\d[\s-]?\d{3}[\s-]?\d{4}\b/);
    expect(raw).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
  });

  it("leaves out a pair whose first quote or lines are missing", () => {
    const quote = () => loadRealQuotes()[0] ?? null;
    const good = JSON.parse(readFileSync(join(pairDir, "thrillhouse-5kw.json"), "utf8"));
    expect(asRealPair(good, "thrillhouse-5kw", (id) => loadRealQuotes().find((q) => q.id === id) ?? null)).not.toBeNull();
    expect(asRealPair(good, "other-id", quote)).toBeNull();
    expect(asRealPair({ ...good, quotes: [{ label: "smaller", from: "no-such-quote" }, good.quotes[1]] }, good.id, () => null)).toBeNull();
    expect(asRealPair({ ...good, quotes: [good.quotes[0], { ...good.quotes[1], items: [] }] }, good.id, quote)).toBeNull();
    expect(readRealPairs(["no-such-pair"])).toEqual([]);
  });
});

describe("thrillhouse-5kw: two packages from one installer", () => {
  const file = JSON.parse(readFileSync(join(pairDir, "thrillhouse-5kw.json"), "utf8"));
  const pair = catalog.realPairs.find((p) => p.id === "thrillhouse-5kw")!;
  const start = compareStart("thrillhouse-5kw", catalog)!;
  const sides = compareSides(start, catalog)!;
  const [small, big] = sides as [NonNullable<typeof sides>[number], NonNullable<typeof sides>[number]];
  const pv = (s: typeof small) => s.result.checks.panelsWorstMonth.values as { pvKwh: number; needKwh: number };

  it("starts from the smaller package already among the five, on its home", () => {
    expect(file.quotes[0].from).toBe("installer-page-5kw-lifepo4");
    const smaller = loadRealQuotes().find((q) => q.id === file.quotes[0].from)!;
    expect(pair.home.loads).toEqual(smaller.loads);
    expect(pair.home.cityId).toBe(smaller.cityId);
    expect(pair.quotes[0]?.quoteTotal).toBe(smaller.quoteTotal);
  });

  it("types the bigger package in as its page gives it: the stated total, not the sum of its lines", () => {
    const q = file.quotes[1];
    expect(q.source.url).toBe("https://www.thrillhouse.com.ng/thrill-active5kw-solar-inverter-package/");
    expect(q.source.posted).toBe("2025-05");
    expect(q.quoteTotal).toBe(5_284_550);
    expect(q.items).toHaveLength(18);
    const sum = q.items.reduce((s: number, i: { qty: number; unitPrice: number }) => s + i.qty * i.unitPrice, 0);
    expect(sum).toBe(5_284_250);
    expect(q.assumed.length).toBeGreaterThan(0);
    expect(q.assumedIn.ms).toHaveLength(q.assumed.length);
  });

  it("opens in Compare as two real quotes on one home, neither made up", () => {
    expect(start.set?.quotes.map((l) => l.realId)).toEqual(["thrillhouse-5kw:0", "thrillhouse-5kw:1"]);
    expect(sides.map((s) => [s.madeUp, s.real?.label])).toEqual([
      [false, "smaller"],
      [false, "bigger"],
    ]);
    expect(pairQuoteOf("thrillhouse-5kw:9", catalog.realPairs)).toBeNull();
  });

  it("answers Don't pay yet for the smaller package and Check before you pay for the bigger one", () => {
    expect(small.result.verdict).toBe("dont_pay_yet");
    expect(big.result.verdict).toBe("check_before_you_pay");
    expect(small.result.checks.panelsWorstMonth.status).toBe("fail");
    expect(big.result.checks.nightBattery.status).toBe("pass");
    expect(big.result.checks.panelsWorstMonth.status).toBe("pass");
    expect([two(pv(big).pvKwh), two(pv(big).needKwh)]).toEqual(["15.60", "15.55"]);
    expect(big.result.checks.safety.values.missingKey).toEqual(["earthing"]);
    const s = standing(sides);
    expect(s.kind === "best" && s.side.n).toBe(2);
  });

  it("README.md and README.ms.md say what the engine answers, with the link that opens the pair", () => {
    const link = "https://fitcarry.sasateguh.com/check?compare=thrillhouse-5kw";
    for (const [path, words] of [
      ["README.md", en],
      ["README.ms.md", ms],
    ] as const) {
      const text = read(path);
      const para = text.split("\n").find((l) => l.includes(link));
      expect(para, path).toBeDefined();
      for (const bit of [words.verdict.check_before_you_pay, naira(5_284_550), naira(5_284_250), two(pv(big).pvKwh), two(pv(big).needKwh), "10.24 kWh", "9 × 605 W"]) {
        expect(para, `${path}: ${bit}`).toContain(bit);
      }
    }
  });

  // What the results page shows: one status per card, the worst of its checks (src/check/present.ts CARDS).
  const card = (s: typeof small, id: CardId) => worst(CARDS[id].map((c) => s.result.checks[c].status));

  it("the cards for the bigger package: night battery passes, Panels and Safety ask (controller solar input, earthing)", () => {
    expect(card(big, "nightBattery")).toBe("pass");
    expect(big.result.checks.panelsWorstMonth.status).toBe("pass");
    expect(card(big, "panels")).toBe("question");
    expect(big.result.checks.mppt.status).toBe("question");
    expect(toneOf(card(big, "safety"))).toBe("warn");
  });

  it("the write-up says what the bigger package's cards show, after the five quotes", () => {
    const text = read("docs/launch/description.md");
    // Each clause follows a card: it is only written when the card shows that status.
    const night = card(big, "nightBattery") === "pass" ? "the battery lasts the night" : null;
    const panels =
      card(big, "panels") === "question" && big.result.checks.panelsWorstMonth.status === "pass" && big.result.checks.mppt.status === "question"
        ? "July panels just cover the day; its page doesn't give the controller's solar input"
        : null;
    const earth = (big.result.checks.safety.values.missingKey as string[]).includes("earthing") ? "or earthing" : null;
    expect([night, panels, earth]).not.toContain(null);
    const line = `For the website quote's home, the installer's bigger package is ${en.verdict[big.result.verdict]}: ${night} and ${panels} ${earth}.`;
    const at = text.indexOf(line);
    expect(at).toBeGreaterThan(text.indexOf("The fifth was"));
    expect(at).toBeLessThan(text.indexOf("\nThe problem\n"));
    expect(text).not.toMatch(/panels pass/);
  });

  it("README.md and README.ms.md name both questions the Panels and Safety cards leave open", () => {
    for (const [path, bits] of [
      ["README.md", ["charge controller's maximum solar input", "earthing line", "lasts the night"]],
      ["README.ms.md", ["input solar maksimum pengawal cas", "pembumian", "cukup untuk malam"]],
    ] as const) {
      const text = read(path);
      const para = text.split("\n").find((l) => l.includes("check?compare=thrillhouse-5kw"))!;
      for (const bit of bits) expect(para, `${path}: ${bit}`).toContain(bit);
      expect(para).not.toMatch(/panels pass|panel lulus/);
    }
  });

  it("names every package and source in English and Malay", () => {
    for (const words of [en, ms]) {
      for (const q of pair.quotes) {
        expect(words.compare.real).toHaveProperty(q.label);
        expect(words.compare.from).toHaveProperty(q.source.by);
      }
      expect(words.compare.realLink.length).toBeGreaterThan(0);
    }
  });

  it("forgets where a quote came from once it is changed", () => {
    expect(start.draft.realId).toBe("thrillhouse-5kw:0");
    expect(draftSchema.safeParse(start.draft).success).toBe(true);
    const changed = applyChange(start.draft, { ...noChange, removeLoads: ["pump_1hp"] }, catalog);
    expect(changed.realId).toBeUndefined();
  });
});
