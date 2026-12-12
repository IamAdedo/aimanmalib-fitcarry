import { localeTag, siteConfig, type Locale } from "@/config/site";

const tag = localeTag;

const nairaOptions: Intl.NumberFormatOptions = { style: "currency", currency: "NGN", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 };
const naira = new Map<Locale, Intl.NumberFormat>();

/** A quote total in naira, whole numbers ("₦1,800,000"). */
export function formatNaira(locale: Locale, amount: number): string {
  let format = naira.get(locale);
  if (!format) naira.set(locale, (format = new Intl.NumberFormat(tag(locale), nairaOptions)));
  return format.format(amount);
}

/** A calendar day ("12 January 2027") in the site's time zone (config/site.json timeZone), for share link dates. */
export function formatDay(locale: Locale, iso: string): string {
  return new Intl.DateTimeFormat(tag(locale), { dateStyle: "long", timeZone: siteConfig.timeZone }).format(new Date(iso));
}
