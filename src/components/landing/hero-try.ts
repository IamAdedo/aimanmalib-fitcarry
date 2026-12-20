// What the hero phone shows when "Try a sample" is pressed (docs/DECISIONS.md D21): the made-up quote's lines, the three totals the
// checks start from, then the verdict and the first check. Worked out on the server by the same engine as
// /check?sample=<id>, so the phone and the full result always agree; the client only plays it back.
import type { Catalog } from "@/check/catalog";
import { sampleDraft } from "@/check/samples";
import { toEngineInput } from "@/check/draft";
import { cardViews, leadCard, toneOf, verdictTone, type CardView } from "@/check/present";
import { cityOf, resultLead } from "@/check/result-context";
import { localeTag, type Locale } from "@/config/site";
import { runCheck } from "@/engine";
import { formatMessage } from "@/i18n/format";

export type HeroTryView = {
  sampleId: string;
  lead: string;
  verdict: string;
  tone: "pass" | "warn" | "fail";
  /** The first check to look at, named and explained, as the result page shows it under the verdict. */
  why: { title: string; text: string } | null;
  lines: { qty: number; name: string; spec: string }[];
  totals: { label: string; value: string }[];
  card: CardView | null;
};

type Line = { category: string; qty: number; kva?: number | null; watts?: number | null; volts?: number | null; ah?: number | null };

export function heroTryView(catalog: Catalog, locale: Locale, sampleId: string): HeroTryView | null {
  const sample = catalog.samples.find((s) => s.id === sampleId);
  if (!sample) return null;
  const t = (key: string, params?: Record<string, string | number>) => formatMessage(locale, key, params);
  const nf = new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 1 });
  const draft = sampleDraft(sample);
  const result = runCheck(toEngineInput(draft, catalog));
  const city = cityOf(catalog, draft);
  const top = leadCard(cardViews(locale, result)) ?? null;
  const spec = (i: Line) => {
    if (i.category === "inverter" && i.kva) return t("landing.try.spec.kva", { kva: nf.format(i.kva) });
    if (i.category === "battery" && i.volts && i.ah) return t("landing.try.spec.battery", { volts: nf.format(i.volts), ah: nf.format(i.ah) });
    if (i.category === "panel" && i.watts) return t("landing.try.spec.watts", { watts: nf.format(i.watts) });
    return "";
  };
  const e = result.energy;
  return {
    sampleId,
    lead: city ? resultLead(t, draft, city) : "",
    verdict: t(`verdict.${result.verdict}`),
    tone: verdictTone[result.verdict],
    why: top && toneOf(top.status) !== "pass" ? { title: t(`card.${top.id}`), text: top.text } : null,
    lines: (sample.items as Line[]).map((i) => ({ qty: i.qty, name: t(`category.${i.category}`), spec: spec(i) })),
    totals: [
      { label: t("landing.try.totals.peak"), value: t("landing.try.unit.watts", { n: nf.format(e.peakWatts) }) },
      { label: t("landing.try.totals.night"), value: t("landing.try.unit.kwh", { n: nf.format(e.nightKwh) }) },
      { label: t("landing.try.totals.day"), value: t("landing.try.unit.kwh", { n: nf.format(e.needKwh ?? e.dayKwh + e.nightKwh) }) },
    ],
    card: top,
  };
}
