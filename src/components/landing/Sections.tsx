// The landing page's story below the hero, on the paper sheet: why it matters (the problem) first, then how it works,
// what you get, then the data, questions and honest limits, folded (ADR 0061). Copy comes from messages/<locale>.json (landing.*); lists and their order from
// config/landing.json; figures from src/landing/facts.ts.
import Link from "next/link";
import { DeviceFrame } from "@/components/landing/DeviceFrame";
import { ShotPicture } from "@/components/landing/ShotPicture";
import { Icon } from "@/components/Icon";
import { SunYear } from "@/components/landing/SunYear";
import { NightBars } from "@/components/landing/NightBars";
import { SunStrip } from "@/components/landing/SunStrip";
import type { LandingFacts } from "@/landing/facts";
import type { NightFacts } from "@/landing/night";
import type { SunStripFacts } from "@/landing/sunshine";
import { cropKinds, cropProps, factParams, landingConfig, nightParams, shotProps, stepKinds } from "@/landing/view";
import { localeTag, type Locale } from "@/config/site";
import { monthNamesFor } from "@/check/result-context";
import { SunPath } from "./SunPath";
import { Fold } from "./Fold";

type T = (key: string, params?: Record<string, string | number>) => string;

/** Three steps, each with the screen it happens on (real captures). The made-up quote lies over the first phone, whose
 *  screen shows the line the reader filled in from it. */
export function HowItWorks({ t, locale }: { t: T; locale: Locale }) {
  const { slip } = landingConfig;
  return (
    <section className="chapter" id="how" aria-labelledby="how-title">
      <SunPath id="how" />
      <h2 className="chapter__title" id="how-title">{t("landing.how.title")}</h2>
      <p className="chapter__lead">{t("landing.how.lead")}</p>
      <ol className="how-steps rail" tabIndex={0} aria-labelledby="how-title">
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
      <SunPath id="what" />
      <h2 className="chapter__title" id="what-title">{t("landing.gets.title")}</h2>
      <p className="chapter__lead">{t("landing.gets.lead")}</p>
      <div className="gets rail" tabIndex={0} role="group" aria-labelledby="what-title">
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

export function WhyItMatters({ t, facts, night, locale }: { t: T; facts: LandingFacts; night: NightFacts; locale: Locale }) {
  const p = factParams(facts, locale);
  const n = nightParams(night, facts, locale);
  const rows = {
    access: { params: p.access, href: facts.access.source },
    study: { params: p.study, href: facts.study.source },
    petrol: { params: p.petrol, href: facts.petrol.source },
    generator: { params: p.generator, href: facts.generator.source },
    night: { params: n.row, href: landingConfig.night.more },
    season: { params: p.season, href: facts.season.source },
  };
  const leaves = landingConfig.whyLeaves.leaves.map((leaf) =>
    leaf.filter((id): id is keyof typeof rows => id in rows).map((id) => ({ id, ...rows[id] })),
  );
  return (
    <section className="chapter" id="why" aria-labelledby="why-title">
      <SunPath id="why" />
      <h2 className="chapter__title" id="why-title">{t("landing.why.title")}</h2>
      <p className="chapter__lead">{t("landing.why.lead")}</p>
      <div className="ledger rail" tabIndex={0} role="group" aria-labelledby="why-title">
        {leaves.map((leaf) => (
          <ul className="ledger__leaf" key={leaf.map((row) => row.id).join("-")}>
            {leaf.map((row) => (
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
                    format={(v) => new Intl.NumberFormat(localeTag(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v)}
                    t={t}
                  />
                ) : null}
                {row.id === "night" ? (
                  <NightBars
                    night={night}
                    t={t}
                    hours={n.hours}
                    naira={n.naira}
                    lineName={(line) => (line.id === "generator" ? t("landing.why.night.generatorName") : t("landing.why.night.sampleName", { title: t(`samples.${line.id}.title`) }))}
                    note={t("landing.why.night.note", n.row)}
                  />
                ) : null}
                <a className="ledger__source" href={row.href} {...(row.href.startsWith("/") ? {} : { rel: "noopener noreferrer", target: "_blank" })}>
                  {t(`landing.why.${row.id}.source`, row.params)}
                </a>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

export function DataWeUse({ t, facts, strip, locale }: { t: T; facts: LandingFacts; strip: SunStripFacts; locale: Locale }) {
  const params = factParams(facts, locale).data;
  const one = new Intl.NumberFormat(localeTag(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <section className="chapter chapter--fold" id="data" aria-labelledby="data-title">
      <SunPath id="data" />
      <Fold titleId="data-title" title={t("landing.data.title")}>
        <p className="chapter__lead">{t("landing.data.lead")}</p>
        <div className="data__body">
          <SunStrip strip={strip} t={t} format={(v) => one.format(v)} />
          <ul className="plain-list">
            {landingConfig.data.map((id) => (
              <li key={id}>{t(`landing.data.${id}`, params)}</li>
            ))}
          </ul>
        </div>
      </Fold>
    </section>
  );
}

export function Questions({ t }: { t: T }) {
  return (
    <section className="chapter chapter--fold" id="faq" aria-labelledby="faq-title">
      <SunPath id="faq" />
      <Fold titleId="faq-title" title={t("landing.faq.title")}>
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
      </Fold>
    </section>
  );
}

export function HonestLimits({ t }: { t: T }) {
  return (
    <section className="chapter chapter--fold" id="limits" aria-labelledby="limits-title">
      <SunPath id="limits" />
      <Fold titleId="limits-title" title={t("landing.limits.title")}>
        <ul className="plain-list">
          {landingConfig.limits.map((id) => (
            <li key={id}>{t(`landing.limits.${id}`)}</li>
          ))}
        </ul>
      </Fold>
    </section>
  );
}
