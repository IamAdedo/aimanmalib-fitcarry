// The landing page's story below the hero, on the paper sheet: why it matters (the problem) first, then how it works,
// what you get, the data, questions and honest limits. Copy comes from messages/<locale>.json (landing.*); lists and their order from
// config/landing.json; figures from src/landing/facts.ts.
import Link from "next/link";
import { DeviceFrame } from "@/components/landing/DeviceFrame";
import { Icon } from "@/components/Icon";
import type { LandingFacts } from "@/landing/facts";
import { factParams, landingConfig, shotProps, stepKinds } from "@/landing/view";
import type { Locale } from "@/config/site";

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
              <DeviceFrame kind="phone" {...shotProps(id, locale)} alt={t(`landing.how.${id}.alt`)} />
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

export function WhatYouGet({ t, locale }: { t: T; locale: Locale }) {
  return (
    <section className="chapter" id="what" aria-labelledby="what-title">
      <h2 className="chapter__title" id="what-title">{t("landing.gets.title")}</h2>
      <p className="chapter__lead">{t("landing.gets.lead")}</p>
      <div className="gets">
        <DeviceFrame kind="browser" {...shotProps("desktop", locale)} alt={t("landing.gets.browserAlt")} />
        <dl className="gets__list">
          {landingConfig.gets.map((id) => (
            <div className="gets__item" key={id}>
              <dt>{t(`landing.gets.${id}.title`)}</dt>
              <dd>{t(`landing.gets.${id}.text`, { how: t("how.title"), table: t("chart.table"), ask: t("ask.title"), chip: t("ask.chips.ac") })}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function WhyItMatters({ t, facts, locale }: { t: T; facts: LandingFacts; locale: Locale }) {
  const p = factParams(facts, locale);
  const rows = [
    { id: "access", params: p.access, href: facts.access.source },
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
