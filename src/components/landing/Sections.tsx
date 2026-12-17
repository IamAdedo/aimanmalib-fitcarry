// The landing page's story below the hero, on the paper sheet: why it matters (the problem) first, then how it works,
// what you get, the data, questions and honest limits. Copy comes from messages/<locale>.json (landing.*); lists and their order from
// config/landing.json; figures from src/landing/facts.ts.
import Link from "next/link";
import { DeviceFrame } from "@/components/landing/DeviceFrame";
import { ShotPicture } from "@/components/landing/ShotPicture";
import { Icon } from "@/components/Icon";
import { SunYear } from "@/components/landing/SunYear";
import type { LandingFacts } from "@/landing/facts";
import { cropKinds, cropProps, factParams, landingConfig, shotProps, stepKinds } from "@/landing/view";
import { localeTag, type Locale } from "@/config/site";
import { monthNamesFor } from "@/check/result-context";

type T = (key: string, params?: Record<string, string | number>) => string;

/** Three steps, each with the screen it happens on (real captures). The made-up quote lies over the first phone, whose
 *  screen shows the line the reader filled in from it. */
export function HowItWorks({ t, locale }: { t: T; locale: Locale }) {
  const { slip } = landingConfig;
  return (
    <section className="chapter" id="how" aria-labelledby="how-title">
      <h2 className="chapter__title" id="how-title">{t("landing.how.title")}</h2>
      <p className="chapter__lead">{t("landing.how.lead")}</p>
      <ol className="how-steps">
        {stepKinds.map((id, i) => (
          <li className="how-steps__item" key={id}>
            <span className="how-steps__count" aria-hidden="true">{i + 1}</span>
            <h3 className="how-steps__title">{t(`landing.how.${id}.title`)}</h3>
            <p className="how-steps__text">
              {t(`landing.how.${id}.text`, { a: t("verdict.looks_right"), b: t("verdict.check_before_you_pay"), c: t("verdict.dont_pay_yet") })}
            </p>
            <div className="how-steps__screen">
              <DeviceFrame {...shotProps(id, locale)} alt={t(`landing.how.${id}.alt`)} />
              {id === "quote" ? (
                // eslint-disable-next-line @next/next/no-img-element -- static picture; no resizing service is needed
                <img className="how-steps__slip" src={slip.file} width={slip.width} height={slip.height} alt={t("landing.how.slipAlt")} decoding="sync" />
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      <p className="how-steps__caption">{t("landing.how.caption")}</p>
      <Link className="chapter__more" href="/how-it-works">{t("landing.how.more")}</Link>
    </section>
  );
}

/** Three parts of one real result, large enough to read on a phone. Numbered tabs stick out of each picture's edge like
 *  index tabs on paper; the note with the same number says what that line is for. */
export function WhatYouGet({ t, locale }: { t: T; locale: Locale }) {
  const words = { how: t("how.title"), table: t("chart.table"), ask: t("ask.title"), chip: t("ask.chips.ac") };
  return (
    <section className="chapter" id="what" aria-labelledby="what-title">
      <h2 className="chapter__title" id="what-title">{t("landing.gets.title")}</h2>
      <p className="chapter__lead">{t("landing.gets.lead")}</p>
      <div className="gets">
        {cropKinds.map((id) => {
          const { picture, marks } = cropProps(id, locale);
          return (
            <div className={`gets__part gets__part--${id}`} key={id}>
              <h3 className="gets__title">{t(`landing.gets.${id}.title`)}</h3>
              <p className="gets__text">{t(`landing.gets.${id}.text`, words)}</p>
              <div className="gets__shot">
                <ShotPicture {...picture} alt={t(`landing.gets.${id}.alt`)} className="gets__picture" />
                {marks.map((mark, i) => (
                  <span className="tab gets__tab" style={{ top: `${mark.top}%` }} aria-hidden="true" key={mark.id}>{i + 1}</span>
                ))}
              </div>
              <ol className="gets__notes">
                {marks.map((mark, i) => (
                  <li key={mark.id}>
                    <span className="tab" aria-hidden="true">{i + 1}</span>
                    <p>{t(`landing.gets.${id}.notes.${mark.id}`)}</p>
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
        <div className="gets__more">
          {landingConfig.getsMore.map((id) => (
            <div key={id}>
              <h3 className="gets__title">{t(`landing.gets.${id}.title`)}</h3>
              <p className="gets__text">{t(`landing.gets.${id}.text`, words)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhyItMatters({ t, facts, locale }: { t: T; facts: LandingFacts; locale: Locale }) {
  const p = factParams(facts, locale);
  const rows = [
    { id: "access", params: p.access, href: facts.access.source },
    { id: "study", params: p.study, href: facts.study.source },
    { id: "petrol", params: p.petrol, href: facts.petrol.source },
    { id: "generator", params: p.generator, href: facts.generator.source },
    { id: "season", params: p.season, href: facts.season.source },
  ] as const;
  return (
    <section className="chapter" id="why" aria-labelledby="why-title">
      <h2 className="chapter__title" id="why-title">{t("landing.why.title")}</h2>
      <p className="chapter__lead">{t("landing.why.lead")}</p>
      <ul className="ledger">
        {rows.map((row) => (
          <li className="ledger__row" key={row.id}>
            <p className="ledger__value">{t(`landing.why.${row.id}.value`, row.params)}</p>
            <p className="ledger__text">{t(`landing.why.${row.id}.text`, row.params)}</p>
            {row.id === "season" ? (
              <SunYear
                monthly={facts.season.monthly}
                dull={facts.season.dullMonth}
                bright={facts.season.brightMonth}
                city={facts.season.city}
                monthNames={monthNamesFor(locale)}
                format={(n) => new Intl.NumberFormat(localeTag(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n)}
                t={t}
              />
            ) : null}
            <a className="ledger__source" href={row.href} rel="noopener noreferrer" target="_blank">
              {t(`landing.why.${row.id}.source`, row.params)}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DataWeUse({ t, facts, locale }: { t: T; facts: LandingFacts; locale: Locale }) {
  const params = factParams(facts, locale).data;
  return (
    <section className="chapter chapter--split" id="data" aria-labelledby="data-title">
      <div>
        <h2 className="chapter__title" id="data-title">{t("landing.data.title")}</h2>
        <p className="chapter__lead">{t("landing.data.lead")}</p>
      </div>
      <ul className="plain-list">
        {landingConfig.data.map((id) => (
          <li key={id}>{t(`landing.data.${id}`, params)}</li>
        ))}
      </ul>
    </section>
  );
}

export function Questions({ t }: { t: T }) {
  return (
    <section className="chapter chapter--split" id="faq" aria-labelledby="faq-title">
      <h2 className="chapter__title" id="faq-title">{t("landing.faq.title")}</h2>
      <div className="faq">
        {landingConfig.faq.map((id) => (
          <details className="faq__item" key={id}>
            <summary className="faq__q">
              <span>{t(`landing.faq.${id}.q`)}</span>
              <Icon name="plus" className="faq__icon" />
            </summary>
            <p className="faq__a">{t(`landing.faq.${id}.a`)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function HonestLimits({ t }: { t: T }) {
  return (
    <section className="chapter chapter--split" id="limits" aria-labelledby="limits-title">
      <h2 className="chapter__title" id="limits-title">{t("landing.limits.title")}</h2>
      <ul className="plain-list">
        {landingConfig.limits.map((id) => (
          <li key={id}>{t(`landing.limits.${id}`)}</li>
        ))}
      </ul>
    </section>
  );
}
