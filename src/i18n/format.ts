import type { Locale } from "@/config/site";
import { translate } from "./translate";

export type FormatParams = Record<string, number | string | string[] | null>;

const numberFormat: Record<Locale, Intl.NumberFormat> = {
  en: new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }),
  ms: new Intl.NumberFormat("ms-MY", { maximumFractionDigits: 2 }),
};

function show(locale: Locale, value: FormatParams[string]): string {
  if (value === null) return "?";
  if (typeof value === "number") return numberFormat[locale].format(value);
  if (Array.isArray(value)) return value.join(", ");
  return value;
}

/** Translates a key and fills {name} placeholders. Unknown placeholders stay visible so a missing value is noticed. */
export function formatMessage(locale: Locale, key: string, params: FormatParams = {}): string {
  return translate(locale, key).replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? show(locale, params[name] as FormatParams[string]) : whole,
  );
}
