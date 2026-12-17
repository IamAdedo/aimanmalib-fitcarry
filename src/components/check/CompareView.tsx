"use client";

import { compareConfig, measureOf, needWhy, standing, type Side } from "@/check/compare";
import { CARD_ORDER, cardViews, displayParams, fixLines, toneOf, verdictTone, type CardView } from "@/check/present";
import { localeTag, type Locale } from "@/config/site";
import { formatNaira } from "@/i18n/display";
import { Icon } from "@/components/Icon";

type T = (key: string, params?: Record<string, string | number>) => string;

/** One bar; every bar has the home's need at the same place, so two quotes can be read against the one line. */
function NeedBar({ fill, tone }: { fill: number; tone: string }) {
  const need = `${100 / compareConfig.barFull}%`;
  return (
    <svg className={`vs-bar vs-bar--${tone}`} aria-hidden="true" focusable="false">
      <rect className="vs-bar__track" width="100%" height="100%" rx="4" />
      <rect className="vs-bar__fill" width={`${fill * 100}%`} height="100%" rx="4" />
      <line className="vs-bar__need" x1={need} x2={need} y1="-4" y2="18" />
    </svg>
  );
}

function headline(sides: Side[], cards: CardView[][], locale: Locale, t: T): { title: string; why: string } {
  const s = standing(sides);
  if (s.kind === "none_ready") return { title: t("compare.title.none_ready"), why: t("compare.why.none_ready") };
  if (s.kind === "level") {
    const list = new Intl.ListFormat(localeTag(locale), { type: "conjunction" }).format(s.sides.map((x) => String(x.n)));
    const why = s.low ? t("compare.why.levelLow", { n: s.low.n, total: formatNaira(locale, s.low.total as number) }) : t("compare.why.level");
    return { title: t("compare.title.level", { list }), why };
  }
  const title = t("compare.title.best", { n: s.side.n });
  if (!s.rival || !s.gap) return { title, why: t("compare.why.only") };
  const params = { rival: s.rival.n, gap: formatNaira(locale, Math.abs(s.gap)) };
  if (s.gap < 0) return { title, why: t("compare.why.cheaper", params) };
  const short = (cards[s.rival.n - 1] ?? []).filter((c) => c.tone === "fail").map((c) => t(`card.${c.id}`));
  if (short.length === 0) return { title, why: t("compare.why.dearerCheck", params) };
  const names = { ...params, cards: short.join(", ") };
  return s.rival.afterFix.kind === "known"
    ? { title, why: t("compare.why.dearerFixed", { ...names, fixed: formatNaira(locale, s.rival.afterFix.total as number) }) }
    : { title, why: t("compare.why.dearer", names) };
}

function CheckLine({ side, card, cardId, locale, t }: { side: Side; card: CardView | undefined; cardId: string; locale: Locale; t: T }) {
  const measure = measureOf(cardId, side.result);
  const status = card?.status ?? "na";
  const tone = toneOf(status);
  const months = cardId === "payback" && side.result.checks.payback.reason === "estimate" ? displayParams(locale, side.result.checks.payback.values).months : null;
  let text = card?.text ?? "";
  if (measure) {
    const shown = displayParams(locale, side.result.checks[measure.check].values);
    text = t(`compare.has.${cardId}`, { have: shown[measure.have] as number, need: shown[measure.need] as number });
  } else if (typeof months === "number") text = t("compare.months", { months });
  return (
    <li className="vs-line">
      <span className="vs-line__who">{t("compare.quote", { n: side.n })}</span>
      <span className={`badge badge--${tone} vs-line__badge`}>
        <Icon name={tone} />
        {t(`status.${status}`)}
      </span>
      <div className="vs-line__what">
        {measure ? <NeedBar fill={measure.fill} tone={tone} /> : null}
        {text ? <p>{text}</p> : null}
        {card?.notes.map((n) => (
          <p className="vs-line__note" key={n.check}>{n.text}</p>
        ))}
      </div>
    </li>
  );
}

/** Two or three quotes for one home (ADR 0043): who does best and why, the totals, then every check with one line per quote. */
export function CompareView({
  sides,
  lead,
  locale,
  t,
  onOpen,
  onDrop,
}: {
  sides: Side[];
  lead: string;
  locale: Locale;
  t: T;
  onOpen: (index: number) => void;
  onDrop: (index: number) => void;
}) {
  const cards = sides.map((s) => cardViews(locale, s.result));
  const nf = new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 1 });
  const month = new Intl.DateTimeFormat(localeTag(locale), { month: "long", year: "numeric", timeZone: "UTC" });
  const top = headline(sides, cards, locale, t);
  const ids = CARD_ORDER.filter((id) => cards.some((c) => c.some((x) => x.id === id)));
  const fixes = sides.map((s) => fixLines(s.result, t, (n) => nf.format(n)));
  const backs = needWhy(sides);
  const list = new Intl.ListFormat(localeTag(locale), { type: "conjunction" });
  const why = backs ? t("compare.needWhy", { list: list.format(backs.map((b) => t("compare.giveBack", { n: b.n, pct: b.pct }))) }) : null;
  return (
    <div className="vs">
      <h1 className="step__title">{top.title}</h1>
      <p className="vs__why">{top.why}</p>
      <p className="vs__lead">{lead}</p>

      <ul className="vs-quotes" aria-label={t("compare.quotes")} data-count={sides.length}>
        {sides.map((s) => {
          const tone = verdictTone[s.result.verdict];
          return (
            <li className={`vs-quote vs-quote--${tone}`} key={s.n} data-quote={s.n}>
              <div className="vs-quote__head">
                <h2 className="vs-quote__name">{t(s.real ? "compare.quoteReal" : s.madeUp ? "compare.quoteMadeUp" : "compare.quote", { n: s.n })}</h2>
                <p className="vs-quote__verdict">
                  <Icon name={tone} />
                  {t(`verdict.${s.result.verdict}`)}
                </p>
              </div>
              {s.real ? (
                <p className="vs-quote__from">
                  <a href={s.real.source.url} target="_blank" rel="noopener noreferrer">
                    {t(`compare.from.${s.real.source.by}`, { package: t(`compare.real.${s.real.label}`), when: month.format(new Date(`${s.real.source.posted}-15T12:00:00Z`)) })}
                  </a>
                </p>
              ) : null}
              <dl className="vs-quote__sums">
                <div>
                  <dt>{t("compare.total")}</dt>
                  <dd>{s.total === null ? t("compare.noTotal") : formatNaira(locale, s.total)}</dd>
                </div>
                <div>
                  <dt>{t("compare.afterFix")}</dt>
                  <dd className={s.afterFix.kind === "known" ? undefined : "vs-quote__words"}>
                    {s.afterFix.kind === "known" ? formatNaira(locale, s.afterFix.total as number) : t(`compare.fixed.${s.afterFix.kind}`)}
                  </dd>
                </div>
              </dl>
              <div className="vs-quote__acts">
                <button type="button" className="btn btn--ghost" onClick={() => onOpen(s.n - 1)}>
                  {t("compare.open", { n: s.n })}
                </button>
                <button type="button" className="line__remove" onClick={() => onDrop(s.n - 1)}>
                  <Icon name="remove" />
                  {t("compare.dropNamed", { n: s.n })}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="vs__fine">{t("compare.fixedNote")}</p>

      <section className="vs-checks" aria-labelledby="vs-checks-title">
        <h2 id="vs-checks-title" className="block__title">{t("compare.checks")}</h2>
        <p className="vs__lead">{t("compare.need", { times: compareConfig.barFull })}</p>
        {ids.map((id) => (
          <div className="vs-check" key={id} data-check={id}>
            <h3 className="card__title">{t(`card.${id}`)}</h3>
            <ul>
              {sides.map((s, i) => (
                <CheckLine key={s.n} side={s} card={cards[i]?.find((c) => c.id === id)} cardId={id} locale={locale} t={t} />
              ))}
            </ul>
            {id === "panels" && why ? <p className="vs__fine" data-need-why>{why}</p> : null}
          </div>
        ))}
        {fixes.some((f) => f.length > 0) ? (
          <div className="vs-check" data-check="fix">
            <h3 className="card__title">{t("fix.title")}</h3>
            <ul>
              {sides.map((s, i) => (
                <li className="vs-line" key={s.n}>
                  <span className="vs-line__who">{t("compare.quote", { n: s.n })}</span>
                  <div className="vs-line__what">
                    {fixes[i]?.length ? fixes[i].map((l) => <p key={l}>{l}</p>) : <p>{t("fix.none")}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
      <p className="disclaimer">{t("disclaimer")}</p>
    </div>
  );
}
