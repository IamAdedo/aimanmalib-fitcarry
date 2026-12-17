import { isPartialLocale, localeShort, locales, type Locale } from "@/config/site";
import { translate } from "@/i18n/translate";
import { LanguagePick } from "./LanguagePick";

/** The one language switch, with its words looked up on the server: each language named in itself, in the order of
 *  config/site.json locales. In the footer it is a plain list of links, so switching works without JavaScript and the
 *  current language is marked, not linked. In a page header (`place="header"`) the same list sits in a disclosure
 *  (LanguagePick) behind the short name, with "beta" beside it while a partial language is chosen. */
export function LanguageSwitch({ current, path = "/", place = "footer" }: { current: Locale; path?: string; place?: "footer" | "header" }) {
  const items = locales.map((locale) => ({ locale, name: translate(locale, `footer.${locale}`), current: locale === current }));

  if (place === "header") {
    return (
      <LanguagePick
        items={items}
        path={path}
        short={localeShort(current)}
        beta={isPartialLocale(current) ? translate(current, "footer.beta") : undefined}
        label={`${translate(current, "footer.language")}: ${translate(current, `footer.${current}`)}`}
      />
    );
  }

  return (
    <nav className="lang" aria-label={translate(current, "footer.language")}>
      <ul>
        {items.map((item) => (
          <li key={item.locale}>
            {item.current ? (
              <span aria-current="true" lang={item.locale}>{item.name}</span>
            ) : (
              <a href={`/lang/${item.locale}?next=${encodeURIComponent(path)}`} lang={item.locale} hrefLang={item.locale} rel="nofollow">
                {item.name}
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
