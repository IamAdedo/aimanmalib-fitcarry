"use client";

import { useState } from "react";
import type { EngineResult } from "@/engine";
import { localeTag, type Locale } from "@/config/site";
import { cardViews, leadCard, questionTexts, toneOf, type CardView } from "@/check/present";
import { Icon } from "@/components/Icon";
import { MonthChart } from "./MonthChart";

type T = (key: string, params?: Record<string, string | number>) => string;

const VERDICT_TONE = { looks_right: "pass", check_before_you_pay: "warn", dont_pay_yet: "fail" } as const;

function Card({ card, t, sources }: { card: CardView; t: T; sources: string[] }) {
  return (
    <article className={`card card--${card.tone}`} aria-labelledby={`card-${card.id}`}>
      <header className="card__head">
        <h3 id={`card-${card.id}`} className="card__title">{t(`card.${card.id}`)}</h3>
        <span className={`badge badge--${card.tone}`}>
          <Icon name={card.tone} />
          {t(`status.${card.status}`)}
        </span>
      </header>
      <p className="card__text">{card.text}</p>
      {card.notes.map((n) => (
        <p className="card__note" key={n.check}>{n.text}</p>
      ))}
      <details className="card__how">
        <summary>{t("how.title")}</summary>
        <p>{t(`how.${card.id}`)}</p>
        {sources.map((s) => (
          <p className="card__source" key={s}>{s}</p>
        ))}
      </details>
    </article>
  );
}

function FixBlock({ result, t, format }: { result: EngineResult; t: T; format: (n: number) => string }) {
  const { inverter, battery, panels } = result.fix;
  const lines: string[] = [];
  if (inverter) lines.push(t("fix.inverter", { kva: format(inverter.kva), watts: format(inverter.watts) }));
  if (battery?.sameType) {
    const s = battery.sameType;
    const cost = s.addedCost ? ` ${t("fix.addedCost", { cost: format(s.addedCost) })}` : "";
    lines.push(t("fix.batterySame", { unitsTotal: s.unitsTotal, series: s.series, parallel: s.parallel, unitsAdd: s.unitsAdd }) + cost);
  }
  if (battery?.lifepo4) {
    const l = battery.lifepo4;
    lines.push(t("fix.batteryLifepo4", { unitsTotal: l.unitsTotal, volts: format(l.volts), ah: format(l.ah) }));
  }
  if (panels) {
    const cost = panels.addedCost ? ` ${t("fix.addedCost", { cost: format(panels.addedCost) })}` : "";
    lines.push(t("fix.panels", { total: panels.total, panelWatts: format(panels.panelWatts), add: panels.add }) + cost);
  }
  return (
    <section className="block" aria-labelledby="fix-title">
      <h2 id="fix-title" className="block__title">{t("fix.title")}</h2>
      {lines.length ? (
        <ul className="fix">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : (
        <p>{t("fix.none")}</p>
      )}
    </section>
  );
}

function Questions({ questions, t }: { questions: string[]; t: T }) {
  const [copied, setCopied] = useState(false);
  const text = [t("questionsBlock.intro"), ...questions.map((q, i) => `${i + 1}. ${q}`)].join("\n");
  return (
    <section className="block" aria-labelledby="questions-title">
      <h2 id="questions-title" className="block__title">{t("questionsBlock.title")}</h2>
      {questions.length ? (
        <>
          <ol className="questions">
            {questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
          <div className="block__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false));
              }}
            >
              <Icon name="copy" />
              {copied ? t("questionsBlock.copied") : t("questionsBlock.copy")}
            </button>
            <a className="btn btn--ghost" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
              <Icon name="chat" />
              {t("questionsBlock.whatsapp")}
            </a>
          </div>
        </>
      ) : (
        <p>{t("questionsBlock.none")}</p>
      )}
    </section>
  );
}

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
  const cards = cardViews(locale, result);
  const top = leadCard(cards);
  const tone = VERDICT_TONE[result.verdict];
  const nf = new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 1 });
  const format = (n: number) => nf.format(n);
  const worstMonth = result.checks.panelsWorstMonth.values.worstMonth;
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
    <div className="result">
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
        <section className="result__cards" aria-label={t("check.result.cards")}>
          {cards.map((c) => (
            <Card key={c.id} card={c} t={t} sources={cardSources[c.id] ?? []} />
          ))}
        </section>
        <div className="result__side">
          <section className="block" aria-labelledby="chart-title">
            <h2 id="chart-title" className="block__title">{t("chart.title")}</h2>
            <MonthChart
              pv={result.monthly.pvKwh}
              need={result.energy.needKwh ?? 0}
              worstMonth={typeof worstMonth === "number" ? worstMonth : null}
              monthNames={monthNames}
              t={t}
              format={format}
            />
          </section>
          <FixBlock result={result} t={t} format={format} />
          <Questions questions={questionTexts(locale, result)} t={t} />
        </div>
      </div>
      <p className="disclaimer">{t("disclaimer")}</p>
    </div>
  );
}
