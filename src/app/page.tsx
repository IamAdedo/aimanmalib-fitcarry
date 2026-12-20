import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { ListenClip } from "@/components/ListenClip";
import { SampleChoices } from "@/components/SampleChoices";
import { DeviceFrame } from "@/components/landing/DeviceFrame";
import { HeroTry } from "@/components/landing/HeroTry";
import { heroTryView } from "@/components/landing/hero-try";
import { Masthead } from "@/components/landing/Masthead";
import { DataWeUse, HonestLimits, HowItWorks, Questions, WhatYouGet, WhyItMatters } from "@/components/landing/Sections";
import { listenProps } from "@/audio/script";
import { loadCatalog, readIrradianceSource } from "@/check/load-catalog";
import { formatMessage } from "@/i18n/format";
import { getLocale } from "@/i18n/locale";
import { landingFacts } from "@/landing/facts";
import { nightFacts } from "@/landing/night";
import { sunStrip } from "@/landing/sunshine";
import { landingConfig, shotProps } from "@/landing/view";
import { otherVoices, pidginListen, pidginVerdict } from "@/landing/pidgin";
import { PidginSection } from "@/components/landing/PidginSection";
import { SunPath } from "@/components/landing/SunPath";
import { FoldOpener } from "@/components/landing/FoldOpener";
import { RealQuotes } from "@/components/landing/RealQuotes";
import { loadRealQuotes } from "@/check/real-quotes";
import { quoteTally, quotesTitle, realQuoteCards, realQuotesConfig } from "@/landing/quotes";
import "./landing.css";
import "./landing-masthead.css";
import "./landing-pidgin.css";
import "./landing-quotes.css";
import "./landing-night.css";
import "./landing-sheet.css";
import "./landing-fold.css";
import "./landing-try.css";

export default async function HomePage() {
  const locale = await getLocale();
  const t = (key: string, params?: Record<string, string | number>) => formatMessage(locale, key, params);
  const catalog = loadCatalog();
  const facts = landingFacts(
    catalog,
    { cityId: landingConfig.facts.city, generatorKva: landingConfig.facts.generatorKva },
    readIrradianceSource(landingConfig.facts.city),
  );
  const night = nightFacts(catalog, facts.generator);
  const strip = sunStrip(catalog, landingConfig.facts.city);
  const quoteCards = realQuoteCards(loadRealQuotes(), catalog, locale);
  const sampleHref = `/check?sample=${encodeURIComponent(landingConfig.heroSample)}`;
  const checkHref = "/check?step=items";
  const pidginClip = pidginListen(t);
  const ownListen = listenProps(t, locale, landingConfig.heroSample);
  // On a Pidgin page the sample's own clip is the one "E fit carry?" plays, so it is not shown twice.
  const listen = ownListen && pidginClip && ownListen.file === pidginClip.file ? null : ownListen;
  const heroTry = heroTryView(catalog, locale, landingConfig.heroSample);
  // The hero's sample button plays the sample inside the phone (HeroTry); the closing call's one opens the full check.
  const actionsFor = (hero: boolean) => (
    <div className="actions">
      <Link className="button button--primary" href={sampleHref} prefetch={false} data-hero-try={hero && heroTry ? "" : undefined}>
        {t("landing.hero.trySample")}
      </Link>
      <Link className="button button--secondary" href={checkHref} prefetch={false}>
        {t("landing.hero.check")}
      </Link>
    </div>
  );
  return (
    <div className="landing">
      <Masthead t={t} checkHref={checkHref} locale={locale} />
      <FoldOpener />
      <main>
        <section className="hero">
          <h1 className="hero__title">{t("home.title")}</h1>
          <p className="hero__subtitle">{t("home.subtitle")}</p>
          <p className="hero__audience">{t("home.audience")}</p>
          <div className="hero__actions">{actionsFor(true)}</div>
          <div className="hero__more">
            <p className="hero__lead">{t("home.lead")}</p>
            <p className="hero__status">{t("home.status")}</p>
          </div>
          <figure className="stage">
            <svg className="stage__sun" viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r="100" />
            </svg>
            <DeviceFrame {...shotProps("phone", locale)} alt={t("landing.hero.phoneAlt")} priority>
              {heroTry ? <HeroTry view={heroTry} locale={locale} href={sampleHref} stepMs={landingConfig.heroTry.stepMs} staggerMs={landingConfig.heroTry.staggerMs} /> : null}
            </DeviceFrame>
            <figcaption className="stage__caption">{t("landing.hero.phoneCaption")}</figcaption>
          </figure>
        </section>
        <div className="paper">
          <RealQuotes t={t} title={quotesTitle(locale, quoteCards.length)} cards={quoteCards} tally={quoteTally(quoteCards)} more={realQuotesConfig.more} />
          <WhyItMatters t={t} facts={facts} night={night} locale={locale} />
          <HowItWorks t={t} locale={locale} />
          <div className="chapter" id="samples">
            <SunPath id="samples" />
            <SampleChoices samples={catalog.samples} pairs={catalog.realPairs} locale={locale} t={t} />
            {listen ? <ListenClip {...listen} fold={t("listen.words")} /> : null}
          </div>
          <PidginSection t={t} verdict={pidginVerdict(catalog)} listen={pidginClip} others={otherVoices(t, catalog)} />
          <WhatYouGet t={t} locale={locale} />
          <DataWeUse t={t} facts={facts} strip={strip} locale={locale} />
          <Questions t={t} />
          <HonestLimits t={t} />
        </div>
        <section className="end" aria-labelledby="end-title">
          <h2 className="end__title" id="end-title">{t("landing.end.title")}</h2>
          <p className="end__text">{t("landing.end.text")}</p>
          {actionsFor(false)}
          <svg className="horizon" viewBox="0 0 240 120" aria-hidden="true">
            <path className="horizon__sun" d="M0 120a120 120 0 0 1 240 0Z" />
          </svg>
        </section>
      </main>
      <SiteFooter locale={locale} path="/" className="footer">
        <p className="signoff" aria-hidden="true">
          {t("brand.name")}
        </p>
      </SiteFooter>
    </div>
  );
}
