import Link from "next/link";
import limits from "@config/limits.json";
import { SheetBar } from "@/components/SheetBar";
import { getLocale } from "@/i18n/locale";
import { formatMessage } from "@/i18n/format";
import "../../check/check.css";
import "../../check/share.css";

/** An unknown, cut-short or expired share link: say which, and offer the check itself. */
export default async function SharedMissing() {
  const locale = await getLocale();
  const t = (key: string, p?: Record<string, string | number>) => formatMessage(locale, key, p);
  return (
    <div className="sheet">
      <SheetBar name={t("brand.name")} homeLabel={t("brand.home")} locale={locale} path="/check" />
      <main className="sheet__paper">
        <div className="flow shared--missing">
          <h1 className="shared__title">{t("shared.missingTitle")}</h1>
          <p>{t("shared.missingText", { days: limits.retentionDays.share })}</p>
          <Link className="btn btn--primary" href="/check?step=items" prefetch={false}>
            {t("shared.cta")}
          </Link>
        </div>
      </main>
    </div>
  );
}
