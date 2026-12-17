import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { landingConfig } from "@/landing/view";

type T = (key: string, params?: Record<string, string | number>) => string;

/** The landing header: the mark, the anchors from config/landing.json nav and one compact "Check my quote" (ADR 0053). */
export function Masthead({ t, checkHref }: { t: T; checkHref: string }) {
  return (
    <header className="masthead">
      <Link className="wordmark" href="/" aria-label={t("brand.home")}>
        <BrandMark className="wordmark__mark" />
        <span className="wordmark__name">{t("brand.name")}</span>
      </Link>
      <nav className="masthead__nav" aria-label={t("landing.nav.label")}>
        {landingConfig.nav.links.map((link) => (
          <a key={link.key} href={`#${link.target}`}>
            {t(`landing.nav.${link.key}`)}
          </a>
        ))}
      </nav>
      <Link className="button button--secondary masthead__cta" href={checkHref} prefetch={false}>
        {t("landing.hero.check")}
      </Link>
    </header>
  );
}
