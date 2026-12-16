import type { Metadata } from "next";
import Link from "next/link";
import story from "@config/story.json";
import { Icon } from "@/components/Icon";
import { StoryPage, StoryPart, Terms } from "@/components/story/StoryPage";
import { loadCatalog } from "@/check/load-catalog";
import { verdictTone } from "@/check/present";
import { loadRealQuotes } from "@/check/real-quotes";
import { localeTag, siteConfig } from "@/config/site";
import { formatNaira } from "@/i18n/display";
import { formatMessage } from "@/i18n/format";
import { getLocale } from "@/i18n/locale";
import { storyMetadata } from "@/story/metadata";
import { quoteRows } from "@/story/quotes";
import "../check/check.css";
import "../check/result.css";
import "../story.css";

const path = "/about";
const { about } = story;

export async function generateMetadata(): Promise<Metadata> {
  return storyMetadata(await getLocale(), "about", path);
}

export default async function AboutPage() {
  const locale = await getLocale();
  const t = (key: string, params?: Record<string, string | number>) => formatMessage(locale, key, params);
  const catalog = loadCatalog();
  const rows = quoteRows(loadRealQuotes(), catalog, locale);
  const month = new Intl.DateTimeFormat(localeTag(locale), { month: "long", year: "numeric", timeZone: "UTC" });
  const facts = { cities: catalog.cities.length, shops: catalog.priceSources?.shops.length ?? 0 };
  const art = (
    <svg className="story__sunrise" viewBox="0 0 240 120" aria-hidden="true">
      <path d="M0 120a120 120 0 0 1 240 0Z" />
    </svg>
  );
  return (
    <StoryPage locale={locale} t={t} path={path} title={t("about.title")} lead={t("about.lead", { event: siteConfig.event })} art={art}>
      <div className="part">
        <Terms rows={about.facts.map((id) => ({ id, title: t(`about.facts.${id}.title`), text: t(`about.facts.${id}.text`, facts) }))} />
      </div>
      <StoryPart id="quotes" wide title={t("about.quotes.title", { count: rows.length })} lead={t("about.quotes.lead")}>
        <ul className="posts">
          {rows.map((q) => {
            const tone = verdictTone[q.verdict];
            return (
              <li className="posts__item" key={q.id}>
                <div>
                  {q.total ? <p className="posts__total">{formatNaira(locale, q.total)}</p> : null}
                  <p>{t("about.quotes.system", { inverter: q.inverter, batteries: q.batteries, panels: q.panels, panelWatts: q.panelWatts })}</p>
                  <p className="posts__from">{t(`about.quotes.${q.site === about.ownPage ? "ownPage" : q.by}`, { site: q.site, when: month.format(new Date(`${q.posted}-15T12:00:00Z`)) })}</p>
                </div>
                <div>
                  <p className={`posts__verdict posts__verdict--${tone}`}>
                    <Icon name={tone} />
                    {t(`verdict.${q.verdict}`)}
                  </p>
                  {q.reason ? (
                    <p>
                      <strong>{t(`card.${q.reason.card}`)}:</strong> {q.reason.text}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </StoryPart>
      <StoryPart id="next" title={t("about.next.title")}>
        <ul className="part__list">
          {about.next.map((id) => (
            <li key={id}>{t(`about.next.${id}`)}</li>
          ))}
        </ul>
      </StoryPart>
      <StoryPart id="contact" title={t("about.contact.title")}>
        <p>{t("about.contact.text")}</p>
        <p className="story__links">
          {about.links.map((l) => (
            <a key={l.id} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>
          ))}
        </p>
        <Link className="btn btn--ghost" href="/how-it-works">
          {t("about.contact.method")}
        </Link>
      </StoryPart>
    </StoryPage>
  );
}
