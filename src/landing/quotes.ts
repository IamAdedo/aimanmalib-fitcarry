// "We checked five real quotes", the first part of the landing sheet: the public quotes in data/real-quotes/, each run
// through the engine when the page is built. Nothing on the cards is typed: the total and the parts come from the data
// file, the answer and its reason from the engine, the words from messages/<locale>.json, and what the post left out
// from the file's own "assumed" list (in the visitor's language when the file carries it, else in English).
import landing from "@config/landing.json";
import story from "@config/story.json";
import type { Verdict } from "@/engine";
import type { Catalog } from "@/check/catalog";
import { verdictTone } from "@/check/present";
import type { RealQuote } from "@/check/real-quotes";
import { defaultLocale, localeTag, type Locale } from "@/config/site";
import { formatNaira } from "@/i18n/display";
import { formatMessage } from "@/i18n/format";
import { quoteRows } from "@/story/quotes";

export const realQuotesConfig = landing.realQuotes;

export interface QuoteCard {
  id: string;
  url: string;
  verdict: Verdict;
  tone: "pass" | "warn" | "fail";
  /** The answer in the visitor's language. */
  answer: string;
  /** The quote total as the post gives it, or null when it gives none. */
  price: string | null;
  system: string;
  /** Where and when it was posted, and by whom; the text of the link to the post. */
  source: string;
  reason: { card: string; text: string } | null;
  /** Titles of the other cards that are not a pass. */
  others: string[];
  assumed: string[];
  assumedLang: Locale;
}

export interface QuoteTally {
  verdict: Verdict;
  tone: "pass" | "warn" | "fail";
  answer: string;
  count: number;
}

/** Worst answer first, so the tally reads the way the cards matter to a buyer. */
const answerOrder: Verdict[] = ["dont_pay_yet", "check_before_you_pay", "looks_right"];

export function realQuoteCards(quotes: readonly RealQuote[], catalog: Catalog, locale: Locale): QuoteCard[] {
  const t = (key: string, params?: Record<string, string | number>) => formatMessage(locale, key, params);
  const month = new Intl.DateTimeFormat(localeTag(locale), { month: "long", year: "numeric", timeZone: "UTC" });
  const byId = new Map(quotes.map((q) => [q.id, q]));
  return quoteRows(quotes, catalog, locale).map((row) => {
    const q = byId.get(row.id)!;
    const own = q.assumedIn?.[locale];
    const assumed = own && own.length === q.assumed.length ? own : q.assumed;
    const who = row.site === story.about.ownPage ? "ownPage" : row.by;
    return {
      id: row.id,
      url: q.source.url,
      verdict: row.verdict,
      tone: verdictTone[row.verdict],
      answer: t(`verdict.${row.verdict}`),
      price: row.total ? formatNaira(locale, row.total) : null,
      system: t("about.quotes.system", { inverter: row.inverter, batteries: row.batteries, panels: row.panels, panelWatts: row.panelWatts }),
      source: t(`about.quotes.${who}`, { site: row.site, when: month.format(new Date(`${row.posted}-15T12:00:00Z`)) }),
      reason: row.reason ? { card: t(`card.${row.reason.card}`), text: row.reason.text } : null,
      others: row.others.map((id) => t(`card.${id}`)),
      assumed,
      assumedLang: assumed === own ? locale : defaultLocale,
    };
  });
}

/** How many cards came out at each answer, worst first; answers no card has are left out. */
export function quoteTally(cards: readonly QuoteCard[]): QuoteTally[] {
  return answerOrder
    .map((verdict) => {
      const of = cards.filter((c) => c.verdict === verdict);
      return { verdict, tone: verdictTone[verdict], answer: of[0]?.answer ?? "", count: of.length };
    })
    .filter((x) => x.count > 0);
}

/** The section title as a full sentence for this many quotes (landing.quotes.titleByCount, "We checked five real
 *  quotes"), or the digits template when the catalog has no sentence for that count, so it still follows the data. */
export function quotesTitle(locale: Locale, count: number): string {
  const key = `landing.quotes.titleByCount.${count}`;
  const title = formatMessage(locale, key);
  return title === key ? formatMessage(locale, "landing.quotes.title", { count }) : title;
}
