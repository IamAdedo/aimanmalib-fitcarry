// "We checked five real quotes": the first part of the landing sheet. A tally of the answers, then one slip per public
// quote with the answer as its coloured head (as on the comparison page), the total, the parts, the main reason, the
// other checks to look at, a link to the post and what the site's defaults filled in. Built by src/landing/quotes.ts.
import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { QuoteCard, QuoteTally } from "@/landing/quotes";
import { SunPath } from "./SunPath";

type T = (key: string, params?: Record<string, string | number>) => string;

export function RealQuotes({ t, title, cards, tally, more }: { t: T; title: string; cards: QuoteCard[]; tally: QuoteTally[]; more: string }) {
  if (cards.length === 0) return null;
  return (
    <section className="chapter realq" id="quotes" aria-labelledby="quotes-title">
      <SunPath id="quotes" />
      <div className="realq__head">
        <div>
          <h2 className="chapter__title" id="quotes-title">{title}</h2>
          <p className="chapter__lead">{t("landing.quotes.lead")}</p>
        </div>
        <ul className="realq__tally">
          {tally.map((x) => (
            <li className={`realq__count realq__count--${x.tone}`} key={x.verdict}>
              <span className="realq__n">{t("landing.quotes.tally", { count: x.count, total: cards.length })}</span>
              <span className="realq__answer">
                <Icon name={x.tone} className="realq__icon" />
                {x.answer}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="realq__list">
        {cards.map((c) => (
          <li className={`realq__slip realq__slip--${c.tone}`} key={c.id} data-quote={c.id}>
            <p className="realq__verdict">
              <Icon name={c.tone} className="realq__icon" />
              {c.answer}
            </p>
            <div className="realq__what">
              <p className="realq__price">{c.price ?? t("landing.quotes.noTotal")}</p>
              <p className="realq__system">{c.system}</p>
              <p className="realq__from">
                <a href={c.url} target="_blank" rel="noopener noreferrer nofollow">
                  <Icon name="link" className="realq__link-icon" />
                  {c.source}
                </a>
              </p>
            </div>
            <div className="realq__why">
              {c.reason ? (
                <p className="realq__reason">
                  <strong>{c.reason.card}:</strong> {c.reason.text}
                </p>
              ) : null}
              {c.others.length > 0 ? <p className="realq__also">{t("landing.quotes.also", { cards: c.others.join(", ") })}</p> : null}
              <details className="realq__gaps">
                <summary>
                  <Icon name="plus" className="realq__gaps-icon" />
                  {t("landing.quotes.gaps", { count: c.assumed.length })}
                </summary>
                <ul className="plain-list realq__assumed" lang={c.assumedLang}>
                  {c.assumed.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </details>
            </div>
          </li>
        ))}
      </ul>
      <p className="realq__note">{t("landing.quotes.note")}</p>
      <Link className="chapter__more" href={more} prefetch={false}>
        {t("landing.quotes.more")}
      </Link>
    </section>
  );
}
