import type { Metadata } from "next";
import Link from "next/link";
import limits from "@config/limits.json";
import story from "@config/story.json";
import appliancesData from "@data/appliances.json";
import generatorsData from "@data/generators.json";
import { ShopPrices, SourceList, WorkedSums } from "@/components/story/Method";
import { SkyMap } from "@/components/story/SkyMap";
import { StoryPage, StoryPart, Terms } from "@/components/story/StoryPage";
import { priceFiles } from "@/check/catalog";
import { loadCatalog, readIrradianceSource } from "@/check/load-catalog";
import { monthNamesFor } from "@/check/result-context";
import { localeTag } from "@/config/site";
import { formatDay, formatNaira } from "@/i18n/display";
import { formatMessage } from "@/i18n/format";
import { getLocale } from "@/i18n/locale";
import { landingFacts } from "@/landing/facts";
import { factParams, landingConfig } from "@/landing/view";
import { storyMetadata } from "@/story/metadata";
import { buildSky } from "@/story/sky";
import { workedExample } from "@/story/worked";
import "../check/check.css";
import "../check/result.css";
import "../story.css";

const path = "/how-it-works";
const { method } = story;

export async function generateMetadata(): Promise<Metadata> {
  return storyMetadata(await getLocale(), "method", path);
}

export default async function HowItWorksPage() {
  const locale = await getLocale();
  const t = (key: string, params?: Record<string, string | number>) => formatMessage(locale, key, params);
  const catalog = loadCatalog();
  const months = monthNamesFor(locale);
  const worked = workedExample(catalog, method.sample);
  const sun = readIrradianceSource(landingConfig.facts.city);
  const facts = landingFacts(catalog, { cityId: landingConfig.facts.city, generatorKva: landingConfig.facts.generatorKva }, sun);
  const data = factParams(facts, locale).data;
  const number = new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 1 });
  const checks = Object.keys(worked.result.checks).length;
  const terms = (group: string, ids: readonly string[], params: Record<string, string | number>) =>
    ids.map((id) => ({ id, title: t(`method.${group}.${id}.title`), text: t(`method.${group}.${id}.text`, params) }));
  const sources = [
    { id: "sun", text: t("landing.data.sun", data), note: t("method.sources.nasa"), href: sun.source, name: "NASA POWER" },
    { id: "petrol", text: t("landing.data.petrol", data), href: facts.petrol.source, name: facts.petrol.publisher },
    { id: "generators", text: t("landing.data.generators", data), href: facts.generator.source, name: generatorsData.models[0]?.model ?? "" },
    { id: "appliances", text: t("landing.data.appliances", data), href: appliancesData.appliances[0]?.source ?? "", name: t("how.sourceAppliances") },
  ];
  return (
    <StoryPage locale={locale} t={t} path={path} title={t("method.title")} lead={t("method.lead")} art={<SkyMap sky={buildSky(catalog.cities)} labels={method.map.labels} months={months} t={t} />}>
      <StoryPart id="roles" title={t("method.roles.title")}>
        <Terms rows={terms("roles", ["read", "confirm", "decide", "ask"], { checks, chip: t("ask.chips.ac") })} />
      </StoryPart>
      <StoryPart id="worked" wide title={t("method.worked.title")} lead={t("method.worked.lead", { total: formatNaira(locale, worked.total ?? 0), city: worked.city })}>
        <WorkedSums worked={worked} months={months} sampleHref={`/check?sample=${encodeURIComponent(method.sample)}`} t={t} format={(n) => number.format(n)} />
      </StoryPart>
      <StoryPart id="checks" title={t("method.checks.title")}>
        <Terms rows={method.checks.map((id) => ({ id, title: t(`card.${id}`), text: t(`how.${id}`) }))} />
        <p className="part__note">{t("how.sourceRules")}</p>
      </StoryPart>
      <StoryPart id="sources" title={t("method.sources.title")}>
        <SourceList rows={sources} t={t} />
        <ShopPrices
          groups={priceFiles.filter((f) => method.prices.includes(f.category)).sort((a, b) => method.prices.indexOf(a.category) - method.prices.indexOf(b.category))}
          t={t}
          money={(n) => formatNaira(locale, n)}
          when={catalog.priceSources ? formatDay(locale, `${catalog.priceSources.retrieved}T12:00:00Z`) : ""}
        />
      </StoryPart>
      <StoryPart id="privacy" title={t("method.privacy.title")}>
        <Terms rows={terms("privacy", ["typed", "file", "share", "address"], { cacheDays: limits.retentionDays.extractCache, shareDays: limits.retentionDays.share })} />
      </StoryPart>
      <StoryPart id="limits" title={t("landing.limits.title")}>
        <ul className="part__list">
          {method.limits.map((id) => (
            <li key={id}>{t(`landing.limits.${id}`)}</li>
          ))}
        </ul>
        <Link className="btn btn--primary" href="/check?step=items" prefetch={false}>
          {t("landing.hero.check")}
        </Link>
      </StoryPart>
    </StoryPage>
  );
}
