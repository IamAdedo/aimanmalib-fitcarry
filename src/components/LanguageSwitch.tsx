import { locales, type Locale } from "@/config/site";
import { translate } from "@/i18n/translate";

/** Plain links so switching language works without JavaScript; the current language is marked, not linked. */
export function LanguageSwitch({ current, path = "/" }: { current: Locale; path?: string }) {
  return (
    <nav className="lang" aria-label={translate(current, "footer.language")}>
      <ul>
        {locales.map((locale) => (
          <li key={locale}>
            {locale === current ? (
              <span aria-current="true" lang={locale}>{translate(locale, `footer.${locale}`)}</span>
            ) : (
              <a href={`/lang/${locale}?next=${encodeURIComponent(path)}`} lang={locale} hrefLang={locale} rel="nofollow">
                {translate(locale, `footer.${locale}`)}
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
