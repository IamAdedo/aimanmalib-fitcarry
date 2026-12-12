import { siteConfig, type Locale } from "@/config/site";

const tag = (locale: Locale) => (locale === "ms" ? "ms-MY" : "en-NG");

const naira: Record<Locale, Intl.NumberFormat> = {
  en: new Intl.NumberFormat(tag("en"), { style: "currency", currency: "NGN", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }),
  ms: new Intl.NumberFormat(tag("ms"), { style: "currency", currency: "NGN", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }),
};

/** A quote total in naira, whole numbers ("₦1,800,000"). */
export function formatNaira(locale: Locale, amount: number): string {
  return naira[locale].format(amount);
}

/** A calendar day ("12 January 2027") in the site's time zone (config/site.json timeZone), for share link dates. */
export function formatDay(locale: Locale, iso: string): string {
  return new Intl.DateTimeFormat(tag(locale), { dateStyle: "long", timeZone: siteConfig.timeZone }).format(new Date(iso));
}
