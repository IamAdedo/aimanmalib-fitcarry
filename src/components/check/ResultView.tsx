"use client";

import { useEffect, useRef } from "react";
import type { EngineResult } from "@/engine";
import { localeTag, type Locale } from "@/config/site";
import { cardViews, leadCard, questionTexts, splitCards, toneOf, verdictTone } from "@/check/present";
import { Icon } from "@/components/Icon";
import { MonthChart } from "./MonthChart";
import { Card, FixBlock, Fold, Questions, type T } from "./ResultParts";

/** Printing a result prints all of it: the folded rows open for the print and close again afterwards. */
function useOpenFoldsForPrint() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opened: HTMLDetailsElement[] = [];
    const before = () => {
      root.current?.querySelectorAll<HTMLDetailsElement>("details.fold__box:not([open])").forEach((d) => {
        d.open = true;
        opened.push(d);
      });
    };
    const after = () => opened.splice(0).forEach((d) => (d.open = false));
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
  return root;
}

/**
 * The result answers first (ADR 0056): the verdict and its main reason, then what to change and what to ask the
 * installer, then the checks that need a look. The checks with nothing to fix and the year chart are folded rows.
 */
export function ResultView({
  locale,
  result,
  t,
  lead,
  sources,
  monthNames,
}: {
  locale: Locale;
  result: EngineResult;
  t: T;
  lead: string;
  sources: { sun: string; appliances: string; petrol: string; prices: string; rules: string };
  monthNames: string[];
}) {
  const root = useOpenFoldsForPrint();
  const cards = cardViews(locale, result);
  const top = leadCard(cards);
  const { look, fine } = splitCards(cards);
  const tone = verdictTone[result.verdict];
  const nf = new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 1 });
  const format = (n: number) => nf.format(n);
  const names = new Intl.ListFormat(localeTag(locale), { type: "conjunction" });
  const worstMonth = result.checks.panelsWorstMonth.values.worstMonth;
  const dullest = typeof worstMonth === "number" ? monthNames[worstMonth - 1] : undefined;
  const cardSources: Record<string, string[]> = {
    carry: [sources.appliances, sources.rules],
    surge: [sources.appliances, sources.rules],
    nightBattery: [sources.appliances, sources.rules],
    panels: [sources.sun, sources.rules],
    voltage: [sources.rules],
    safety: [sources.rules],
    payback: [sources.petrol, sources.sun, sources.rules],
    priceCheck: [sources.prices, sources.rules].filter(Boolean),
  };
  return (
    <div className="result" ref={root}>
      <section className={`verdict verdict--${tone}`} aria-labelledby="verdict-title">
        <p className="verdict__lead">{lead}</p>
        <h1 id="verdict-title" className="verdict__title">
          <Icon name={tone} className="verdict__icon" />
          {t(`verdict.${result.verdict}`)}
        </h1>
        {top && toneOf(top.status) !== "pass" ? (
          <p className="verdict__why">
            <strong>{t(`card.${top.id}`)}:</strong> {top.text}
          </p>
        ) : null}
      </section>

      <div className="result__grid">
        <div className="result__answer">
          <FixBlock result={result} t={t} format={format} />
          <Questions questions={questionTexts(locale, result)} t={t} />
        </div>
        {look.length ? (
          <section className="result__cards" aria-labelledby="cards-title">
            <h2 id="cards-title" className="block__title">{t("check.result.look")}</h2>
            {look.map((c) => (
              <Card key={c.id} card={c} t={t} sources={cardSources[c.id] ?? []} />
            ))}
          </section>
        ) : null}
      </div>

      <div className="result__folds">
        {fine.length ? (
          <Fold id="fine-title" title={t("check.result.fine")} note={names.format(fine.map((c) => t(`card.${c.id}`)))}>
            <div className="fold__cards">
              {fine.map((c) => (
                <Card key={c.id} card={c} t={t} sources={cardSources[c.id] ?? []} />
              ))}
            </div>
          </Fold>
        ) : null}
        <Fold id="chart-title" title={t("chart.title")} note={dullest ? `${t("chart.worst")}: ${dullest}` : undefined}>
          <MonthChart
            pv={result.monthly.pvKwh}
            need={result.energy.needKwh ?? 0}
            worstMonth={typeof worstMonth === "number" ? worstMonth : null}
            monthNames={monthNames}
            t={t}
            format={format}
          />
        </Fold>
      </div>
      <p className="disclaimer">{t("disclaimer")}</p>
    </div>
  );
}
