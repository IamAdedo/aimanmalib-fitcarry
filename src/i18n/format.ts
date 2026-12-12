import { localeTag, type Locale } from "@/config/site";
import { translate } from "./translate";

export type FormatParams = Record<string, number | string | string[] | null>;

const numberFormat = new Map<Locale, Intl.NumberFormat>();

function numbers(locale: Locale): Intl.NumberFormat {
  let format = numberFormat.get(locale);
  if (!format) numberFormat.set(locale, (format = new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 2 })));
  return format;
}

function show(locale: Locale, value: FormatParams[string]): string {
  if (value === null) return "?";
  if (typeof value === "number") return numbers(locale).format(value);
  if (Array.isArray(value)) return value.join(", ");
  return value;
}

/** Translates a key and fills {name} placeholders. Unknown placeholders stay visible so a missing value is noticed. */
export function formatMessage(locale: Locale, key: string, params: FormatParams = {}): string {
  return translate(locale, key).replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? show(locale, params[name] as FormatParams[string]) : whole,
  );
}
