// "We checked five real quotes" on the landing page (src/landing/quotes.ts): one card per file in data/real-quotes/, and
// each card says what the "Tried on real quotes" table of both READMEs says: the same answer, the same total, and a main
// reason the engine gives for that quote. Expected values come from the data files and the engine, so a rule or data
// refresh moves card and check together; a file changed without the README following turns these tests red.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import landing from "@config/landing.json";
import { loadCatalog } from "@/check/load-catalog";
import { toEngineInput } from "@/check/draft";
import { cardViews, leadCard, toneOf } from "@/check/present";
import { loadRealQuotes, realQuoteDraft, realQuoteFiles, type RealQuote } from "@/check/real-quotes";
import { formatNaira } from "@/i18n/display";
import { runCheck } from "@/engine";
import { quoteTally, quotesTitle, realQuoteCards, type QuoteCard } from "@/landing/quotes";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");
const catalog = loadCatalog();
const quotes = loadRealQuotes();
const readmes = { en: read("README.md"), ms: read("README.ms.md") };
const rowOf = (text: string, url: string) => text.split("\n").find((l) => l.startsWith("| [") && l.includes(url));

/** The README table's "Main reason" cell names one of these cards (the cell is prose; these are the words it uses). */
const reasonCard: [RegExp, string][] = [
  [/night hours/, "nightBattery"],
  [/kWp of panels on/, "panels"],
  [/July panels make/, "panels"],
  [/Battery voltage not stated/, "voltage"],
];

/** What differs between a card and its README row: answer, total, and whether the row's main reason is a check the
 *  engine flags for that quote. An empty list means the card says what the README says. */
function readmeMismatches(card: QuoteCard, quote: RealQuote, locale: "en" | "ms"): string[] {
  const row = rowOf(readmes[locale], card.url);
  if (!row) return [`no ${locale} README row for ${card.url}`];
  const out: string[] = [];
  const words = locale === "en" ? en.verdict : ms.verdict;
  if (!row.includes(words[card.verdict])) out.push(`answer ${words[card.verdict]}`);
  const total = `₦${(quote.quoteTotal ?? 0).toLocaleString("en-US")}`;
  if (!row.includes(total)) out.push(`total ${total}`);
  if (locale === "en") {
    const reason = row.split("|")[4] ?? "";
    const named = reasonCard.find(([re]) => re.test(reason))?.[1];
    const result = runCheck(toEngineInput(realQuoteDraft(quote, quote.items, quote.quoteTotal), catalog));
    const flagged = cardViews("en", result).filter((c) => toneOf(c.status) === "warn" || toneOf(c.status) === "fail").map((c) => c.id);
    if (!named || !flagged.includes(named as (typeof flagged)[number])) out.push(`main reason «${reason.trim()}» is not a flagged check`);
  }
  return out;
}

describe("We checked five real quotes", () => {
  const cards = { en: realQuoteCards(quotes, catalog, "en"), ms: realQuoteCards(quotes, catalog, "ms"), pcm: realQuoteCards(quotes, catalog, "pcm") };
  const byUrl = new Map(quotes.map((q) => [q.source.url, q]));

  it("has one card per data file, each linking to its own public post", () => {
    expect(cards.en).toHaveLength(realQuoteFiles().length);
    expect(new Set(cards.en.map((c) => c.url))).toEqual(new Set(quotes.map((q) => q.source.url)));
    for (const c of cards.en) expect(c.url).toMatch(/^https:\/\//);
  });

  it("says on each card what both README tables say: the answer, the total and a reason the engine flags", () => {
    for (const locale of ["en", "ms"] as const)
      for (const c of cards[locale]) expect(readmeMismatches(c, byUrl.get(c.url)!, locale), `${locale} ${c.id}`).toEqual([]);
  });

  it("prints the engine's answer, the quote's own total and the engine's lead reason, worded per language", () => {
    for (const locale of ["en", "ms"] as const)
      for (const c of cards[locale]) {
        const q = byUrl.get(c.url)!;
        const result = runCheck(toEngineInput(realQuoteDraft(q, q.items, q.quoteTotal), catalog));
        const lead = leadCard(cardViews(locale, result))!;
        expect(c.verdict).toBe(result.verdict);
        expect(c.answer).toBe((locale === "en" ? en : ms).verdict[result.verdict]);
        expect(c.price).toBe(formatNaira(locale, q.quoteTotal!));
        expect(c.reason?.text).toBe(lead.text);
        expect(c.others).not.toContain(c.reason?.card);
      }
  });

  it("turns red when a data file changes and the README does not follow", () => {
    const q = quotes[0]!;
    const changed: RealQuote = { ...q, quoteTotal: (q.quoteTotal ?? 0) + 1000, items: q.items.filter((i) => i.category !== "panel") };
    const [card] = realQuoteCards([changed], catalog, "en");
    expect(readmeMismatches(card!, changed, "en").length).toBeGreaterThan(0);
  });

  it("tallies the answers worst first, and the tally matches the README table", () => {
    const tally = quoteTally(cards.en);
    expect(tally.reduce((n, x) => n + x.count, 0)).toBe(cards.en.length);
    for (const x of tally) {
      const rows = readmes.en.split("\n").filter((l) => l.startsWith("| [") && [...byUrl.keys()].some((u) => l.includes(u)));
      expect(rows.filter((l) => l.split("|")[3]?.trim() === en.verdict[x.verdict])).toHaveLength(x.count);
    }
    if (tally.length > 1) expect(tally[0]!.verdict).toBe("dont_pay_yet");
  });

  it("lists what the post left out in Malay line for line, and in English where a language has no list", () => {
    for (const q of quotes) expect(q.assumedIn?.ms, q.id).toHaveLength(q.assumed.length);
    for (const c of cards.ms) {
      expect(c.assumedLang).toBe("ms");
      expect(c.assumed).toEqual(byUrl.get(c.url)!.assumedIn!.ms);
    }
    for (const c of cards.pcm) {
      expect(c.assumedLang).toBe("en");
      expect(c.assumed).toEqual(byUrl.get(c.url)!.assumed);
    }
  });

  it("has its words in both full languages and leads to the page that lists the quotes", () => {
    for (const m of [en, ms]) for (const v of Object.values(m.landing.quotes)) expect(v).not.toBe("");
    expect(Object.keys(ms.landing.quotes).sort()).toEqual(Object.keys(en.landing.quotes).sort());
    expect(landing.realQuotes.more).toMatch(/^\/about#quotes$/);
  });

  it("sits first on the sheet, before the problem and the product", () => {
    const page = read("src/app/page.tsx");
    const at = (tag: string) => page.indexOf(tag);
    expect(at("<RealQuotes")).toBeGreaterThan(at('<div className="paper">'));
    expect(at("<RealQuotes")).toBeLessThan(at("<WhyItMatters"));
  });
});

describe("the section title", () => {
  it("spells the number of quotes as a word in English and Malay, and falls back to digits past the catalog", () => {
    const n = realQuoteFiles().length;
    const sentence = (en.landing.quotes.titleByCount as Record<string, string>)[String(n)];
    expect(quotesTitle("en", n)).toBe(sentence);
    expect(quotesTitle("en", n)).not.toMatch(/\d/);
    expect(quotesTitle("ms", n)).toBe((ms.landing.quotes.titleByCount as Record<string, string>)[String(n)]);
    expect(quotesTitle("pcm", n)).toBe(sentence);
    expect(quotesTitle("en", 5)).toBe("We checked five real quotes");
    expect(quotesTitle("en", 1)).toBe("We checked one real quote");
    expect(quotesTitle("en", 11)).toBe("We checked 11 real quotes");
    expect(quotesTitle("ms", 11)).toBe("Kami menyemak 11 sebut harga sebenar");
  });
});
