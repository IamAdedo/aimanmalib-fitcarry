import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import type { Locale } from "@/config/site";
import { LanguageSwitch } from "./LanguageSwitch";

/** The night bar above the paper sheet on /check and shared pages: the brand mark, linking home, and the language picker. */
export function SheetBar({ name, homeLabel, locale, path }: { name: string; homeLabel: string; locale: Locale; path: string }) {
  return (
    <header className="sheet__bar">
      <Link className="wordmark" href="/" aria-label={homeLabel}>
        <BrandMark className="wordmark__mark" />
        <span>{name}</span>
      </Link>
      <LanguageSwitch place="header" current={locale} path={path} />
    </header>
  );
}
