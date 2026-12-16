// The five public quotes as /about lists them: what was quoted, when, and the engine's answer today.
import { runCheck, type Verdict } from "@/engine";
import type { Locale } from "@/config/site";
import type { Catalog } from "@/check/catalog";
import { toEngineInput } from "@/check/draft";
import { cardViews, leadCard } from "@/check/present";
import { realQuoteDraft, type RealQuote } from "@/check/real-quotes";

export interface QuoteRow {
  id: string;
  site: string;
  by: "buyer" | "installer";
  /** Month of the post, YYYY-MM. */
  posted: string;
  total: number | null;
  inverter: string;
  batteries: number;
  panels: number;
  panelWatts: number;
  verdict: Verdict;
  reason: { card: string; text: string } | null;
}

export function quoteRows(quotes: readonly RealQuote[], catalog: Catalog, locale: Locale): QuoteRow[] {
  return quotes
    .map((q) => {
      const result = runCheck(toEngineInput(realQuoteDraft(q, q.items, q.quoteTotal), catalog));
      const of = (category: string) => q.items.filter((i) => i.category === category);
      const inverter = of("inverter")[0];
      const lead = leadCard(cardViews(locale, result));
      return {
        id: q.id,
        site: q.source.site,
        by: q.source.by,
        posted: q.source.posted,
        total: q.quoteTotal,
        inverter: inverter?.watts ? `${inverter.watts / 1000} kW` : `${inverter?.kva ?? 0} kVA`,
        batteries: of("battery").reduce((n, i) => n + (i.qty ?? 0), 0),
        panels: of("panel").reduce((n, i) => n + (i.qty ?? 0), 0),
        panelWatts: of("panel")[0]?.watts ?? 0,
        verdict: result.verdict,
        reason: lead ? { card: lead.id, text: lead.text } : null,
      };
    })
    .sort((a, b) => b.posted.localeCompare(a.posted) || a.id.localeCompare(b.id));
}
