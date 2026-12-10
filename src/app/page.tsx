import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { getLocale } from "@/i18n/locale";
import { translator } from "@/i18n/translate";

export default async function HomePage() {
  const locale = await getLocale();
  const t = translator(locale);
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
        <p className="hero__status">
          <span className="hero__dot" aria-hidden="true" />
          {t("home.status")}
        </p>
      </main>
      <svg className="horizon" viewBox="0 0 400 200" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
        <path className="horizon__sun" d="M80 200a120 120 0 0 1 240 0Z" />
      </svg>
      <footer className="footer">
        <LanguageSwitch current={locale} path="/" />
      </footer>
    </div>
  );
}
