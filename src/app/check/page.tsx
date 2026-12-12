import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { CheckFlow } from "@/components/check/CheckFlow";
import { readerAvailable } from "@/ai/available";
import { loadCatalog } from "@/check/load-catalog";
import { getLocale } from "@/i18n/locale";
import { translate, translator } from "@/i18n/translate";
import "./check.css";
import "./result.css";
import "./reader.css";
import "./ask.css";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: `${translate(locale, "check.title")} · ${translate(locale, "brand.name")}` };
}

export default async function CheckPage() {
  const locale = await getLocale();
  const t = translator(locale);
  const catalog = loadCatalog();
  return (
    <div className="sheet">
      <header className="sheet__bar">
        <Link className="wordmark" href="/" aria-label={t("brand.home")}>
          <BrandMark className="wordmark__mark" />
          <span>{t("brand.name")}</span>
        </Link>
      </header>
      <main className="sheet__paper">
        <Suspense>
          <CheckFlow catalog={catalog} locale={locale} readerOn={readerAvailable()} />
        </Suspense>
      </main>
      <footer className="sheet__foot">
        <LanguageSwitch current={locale} path="/check" />
      </footer>
    </div>
  );
}
