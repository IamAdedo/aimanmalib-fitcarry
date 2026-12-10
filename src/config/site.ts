import site from "@config/site.json";

export type Locale = "en" | "ms";

export const siteConfig = site;
export const locales = site.locales as Locale[];
export const defaultLocale = site.defaultLocale as Locale;

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as string[]).includes(value);
}
