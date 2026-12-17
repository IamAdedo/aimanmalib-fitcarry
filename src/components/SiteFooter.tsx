import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/config/site";
import { translate } from "@/i18n/translate";
import { LanguageSwitch } from "./LanguageSwitch";

/** The foot of every page: the two reading pages, then the languages, then anything the page adds (the landing page's
 *  name, ADR 0055). `path` is where a language change returns to. */
export function SiteFooter({ locale, path, className, children }: { locale: Locale; path: string; className: string; children?: ReactNode }) {
  const pages = [
    { href: "/how-it-works", label: translate(locale, "footer.how") },
    { href: "/about", label: translate(locale, "footer.about") },
  ];
  return (
    <footer className={className}>
      <nav className="site-links" aria-label={translate(locale, "footer.site")}>
        {pages.map((p) => (
          <Link key={p.href} href={p.href} aria-current={p.href === path ? "page" : undefined}>
            {p.label}
          </Link>
        ))}
      </nav>
      <LanguageSwitch current={locale} path={path} />
      {children}
    </footer>
  );
}
