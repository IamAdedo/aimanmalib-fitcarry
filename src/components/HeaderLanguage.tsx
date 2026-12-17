import { isPartialLocale, localeShort, locales, type Locale } from "@/config/site";
import { translate } from "@/i18n/translate";
import { LanguagePick } from "./LanguagePick";

/** The header's language picker with its words looked up on the server: each language named in itself, in the order of
 *  config/site.json locales, and "beta" beside the short name while a partial language is chosen. */
export function HeaderLanguage({ current, path }: { current: Locale; path: string }) {
  const items = locales.map((locale) => ({ locale, name: translate(locale, `footer.${locale}`), current: locale === current }));
  const label = `${translate(current, "footer.language")}: ${translate(current, `footer.${current}`)}`;
  return (
    <LanguagePick
      items={items}
      path={path}
      short={localeShort(current)}
      beta={isPartialLocale(current) ? translate(current, "footer.beta") : undefined}
      label={label}
    />
  );
}
