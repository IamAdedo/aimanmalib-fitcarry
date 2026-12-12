import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SampleChoices } from "@/components/SampleChoices";
import { loadCatalog } from "@/check/load-catalog";
import { formatMessage } from "@/i18n/format";
import { getLocale } from "@/i18n/locale";
import { translator } from "@/i18n/translate";

export default async function HomePage() {
  const locale = await getLocale();
  const t = translator(locale);
  const { samples } = loadCatalog();
  return (
    <div className="shell">
      <header className="masthead">
        <Link className="wordmark" href="/" aria-label={t("brand.home")}>
          <BrandMark className="wordmark__mark" />
          <span>{t("brand.name")}</span>
        </Link>
      </header>
      <main className="hero">
        <h1 className="hero__title">{t("home.title")}</h1>
        <p className="hero__subtitle">{t("home.subtitle")}</p>
        <p className="hero__lead">{t("home.lead")}</p>
        <div className="hero__actions">
          <Link className="hero__cta" href="/check?step=items">
            {t("home.enterItems")}
          </Link>
          <p className="hero__status">{t("home.status")}</p>
        </div>
        <SampleChoices samples={samples} locale={locale} t={(key, p) => formatMessage(locale, key, p)} />
      </main>
      <footer className="footer">
        <svg className="horizon" viewBox="0 0 240 120" aria-hidden="true">
          <path className="horizon__sun" d="M0 120a120 120 0 0 1 240 0Z" />
        </svg>
        <LanguageSwitch current={locale} path="/" />
      </footer>
    </div>
  );
}
