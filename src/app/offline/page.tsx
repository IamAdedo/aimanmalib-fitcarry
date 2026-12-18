import type { Metadata } from "next";
import Link from "next/link";
import { RetryButton } from "@/components/RetryButton";
import { SheetBar } from "@/components/SheetBar";
import { getLocale } from "@/i18n/locale";
import { translate, translator } from "@/i18n/translate";
import "../check/check.css";
import "../check/share.css";
import "./offline.css";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: `${translate(locale, "offline.title")} · ${translate(locale, "brand.name")}`, robots: { index: false, follow: false } };
}

/** What the service worker shows for a page that was never opened on this device while there is no connection (ADR 0065). */
export default async function OfflinePage() {
  const locale = await getLocale();
  const t = translator(locale);
  return (
    <div className="sheet">
      <SheetBar name={t("brand.name")} homeLabel={t("brand.home")} locale={locale} path="/" />
      <main className="sheet__paper">
        <div className="flow shared--missing offline">
          <svg className="offline__sky" viewBox="0 0 240 72" aria-hidden="true">
            <path className="offline__sun" d="M60 72a60 60 0 0 1 120 0Z" />
            <path className="offline__ground" d="M0 71.25h240" />
          </svg>
          <h1 className="shared__title">{t("offline.title")}</h1>
          <p>{t("offline.text")}</p>
          <p className="offline__need">{t("offline.needNet")}</p>
          <div className="step__actions step__actions--split">
            <RetryButton label={t("offline.retry")} />
            <Link className="btn btn--ghost" href="/check" prefetch={false}>
              {t("offline.cta")}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
