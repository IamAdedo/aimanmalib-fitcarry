// The parts of /how-it-works on the paper sheet that need more than a heading and text.
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { MonthChart } from "@/components/check/MonthChart";
import { toneOf } from "@/check/present";
import type { PriceListing } from "@/check/price-bands";
import type { Status } from "@/engine";
import type { Worked } from "@/story/worked";
import type { T } from "./types";

export function WorkedSums({ worked, months, sampleHref, t, format }: { worked: Worked; months: string[]; sampleHref: string; t: T; format: (n: number) => string }) {
  const { result, city } = worked;
  const month = result.checks.panelsWorstMonth.values.worstMonth;
  return (
    <>
      <ol className="sums">
        {worked.sums.map((s) => {
          const tone = toneOf(s.status as Status);
          // Hours and per cent are read, not multiplied on: the same rounding as on the result page.
          const { hours = 0, percent = 0, ...values } = s.values;
          const params = { ...values, hours: Math.round(hours * 10) / 10, percent: Math.round(percent), city, month: months[(s.values.month ?? 1) - 1] ?? "" };
          return (
            <li className="sums__item" key={s.id}>
              <h3 className="sums__title">{t(`method.worked.${s.id}.title`)}</h3>
              <p className="sums__line">{t(`method.worked.${s.id}.sum`, params)}</p>
              <span className={`badge badge--${tone}`}>
                <Icon name={tone} />
                {t(`status.${s.status}`)}
              </span>
              <p className="sums__text">{t(`method.worked.${s.id}.text`, params)}</p>
            </li>
          );
        })}
      </ol>
      <div className="sums__year">
        <h3 className="sums__title">{t("chart.title")}</h3>
        <MonthChart pv={result.monthly.pvKwh} need={result.energy.needKwh ?? 0} worstMonth={typeof month === "number" ? month : null} monthNames={months} t={t} format={format} />
      </div>
      <Link className="btn btn--ghost" href={sampleHref} prefetch={false}>
        {t("method.worked.open")}
      </Link>
    </>
  );
}

export interface SourceRow {
  id: string;
  text: string;
  note?: string;
  href: string;
  /** Read out after the link text, so the links differ for a screen reader. */
  name: string;
}

export function SourceList({ rows, t }: { rows: SourceRow[]; t: T }) {
  return (
    <ul className="origins">
      {rows.map((r) => (
        <li key={r.id}>
          <p>{r.text}</p>
          {r.note ? <p className="origins__note">{r.note}</p> : null}
          <a href={r.href} target="_blank" rel="noopener noreferrer">
            {t("method.sources.open")}
            <span className="sr-only">: {r.name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function ShopPrices({ groups, t, money, when }: { groups: { category: string; listings: PriceListing[] }[]; t: T; money: (n: number) => string; when: string }) {
  return (
    <div className="shops">
      <h3 className="sums__title">{t("method.sources.prices.title")}</h3>
      <p>{t("method.sources.prices.text", { date: when })}</p>
      <table className="figures">
        <thead>
          <tr>
            <th scope="col">{t("method.sources.item")}</th>
            <th scope="col">{t("method.sources.price")}</th>
          </tr>
        </thead>
        <tbody>
          {groups.flatMap((g) =>
            g.listings.map((l) => (
              <tr key={l.source}>
                <th scope="row">
                  <a href={l.source} target="_blank" rel="noopener noreferrer">{l.product}</a>
                  <span className="shops__shop">{l.shop}</span>
                </th>
                <td>{money(l.price)}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}
