import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import type { Locale } from "@/config/site";
import { landingConfig } from "@/landing/view";
import { LanguageSwitch } from "../LanguageSwitch";
import { AnchorRow } from "./AnchorRow";

type T = (key: string, params?: Record<string, string | number>) => string;

/** The landing header: the mark, the anchors from config/landing.json nav and one compact "Check my quote" (ADR 0053); the
 *  anchor row fades the edge that hides more anchors (ADR 0057); the language picker sits before the button (ADR 0063). */
export function Masthead({ t, checkHref, locale }: { t: T; checkHref: string; locale: Locale }) {
  return (
    <header className="masthead">
      <Link className="wordmark" href="/" aria-label={t("brand.home")}>
        <BrandMark className="wordmark__mark" />
        <span className="wordmark__name">{t("brand.name")}</span>
      </Link>
      <AnchorRow
        label={t("landing.nav.label")}
        links={landingConfig.nav.links.map((link) => ({ href: `#${link.target}`, text: t(`landing.nav.${link.key}`) }))}
      />
      <LanguageSwitch place="header" current={locale} path="/" />
      <Link className="button button--secondary masthead__cta" href={checkHref} prefetch={false}>
        {t("landing.hero.check")}
      </Link>
    </header>
  );
}
