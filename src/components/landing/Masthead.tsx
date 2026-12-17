import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { landingConfig } from "@/landing/view";
import { AnchorRow } from "./AnchorRow";

type T = (key: string, params?: Record<string, string | number>) => string;

/** The landing header: the mark, the anchors from config/landing.json nav and one compact "Check my quote" (ADR 0053); the
 *  anchor row fades the edge that hides more anchors (ADR 0057). */
export function Masthead({ t, checkHref }: { t: T; checkHref: string }) {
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
      <Link className="button button--secondary masthead__cta" href={checkHref} prefetch={false}>
        {t("landing.hero.check")}
      </Link>
    </header>
  );
}
