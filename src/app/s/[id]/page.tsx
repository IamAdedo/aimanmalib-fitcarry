import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SheetBar } from "@/components/SheetBar";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SharedResult } from "@/components/share/SharedResult";
import { loadCatalog } from "@/check/load-catalog";
import { getLocale } from "@/i18n/locale";
import { formatMessage } from "@/i18n/format";
import { formatDay, formatNaira } from "@/i18n/display";
import { sharedView } from "./load";
import "../../check/check.css";
import "../../check/result.css";
import "../../check/share.css";

type Props = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const view = sharedView(id);
  // A shared check is somebody's own quote: never indexed, whatever config/site.json seo.index says (ADR 0022).
  const robots = { index: false, follow: false };
  if (!view) return { robots };
  const { locale, draft } = view.shared;
  const t = (key: string, p?: Record<string, string | number>) => formatMessage(locale, key, p);
  const verdict = t(`verdict.${view.result.verdict}`);
  const total = draft.quoteTotal ? formatNaira(locale, draft.quoteTotal) : t("shared.noTotal");
  const title = t("shared.metaTitle", { verdict });
  const description = t("shared.metaDescription", { total, city: view.cityName });
  return { title, description, robots, openGraph: { title, description, type: "article", url: `/s/${id}` }, twitter: { card: "summary_large_image", title, description } };
}

export default async function SharedPage({ params }: Props) {
  const { id } = await params;
  const view = sharedView(id);
  if (!view) notFound();
  const locale = await getLocale();
  const t = (key: string, p?: Record<string, string | number>) => formatMessage(locale, key, p);
  return (
    <div className="sheet">
      <SheetBar name={t("brand.name")} homeLabel={t("brand.home")} />
      <main className="sheet__paper">
        <div className="flow shared" data-step="result">
          <p className="shared__note" role="note">
            {t("shared.note", { made: formatDay(locale, view.shared.createdAt), until: formatDay(locale, view.shared.expiresAt) })}
          </p>
          <SharedResult draft={view.shared.draft} catalog={loadCatalog()} locale={locale} />
          <section className="shared__own" aria-labelledby="own-title">
            <h2 id="own-title" className="block__title">{t("shared.ctaTitle")}</h2>
            <p>{t("shared.ctaLead")}</p>
            <Link className="btn btn--primary" href="/check?step=items" prefetch={false}>
              {t("shared.cta")}
            </Link>
          </section>
        </div>
      </main>
      <footer className="sheet__foot">
        <LanguageSwitch current={locale} path={`/s/${id}`} />
      </footer>
    </div>
  );
}
