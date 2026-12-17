import site from "@config/site.json";

export type Locale = "en" | "ms" | "pcm" | "ha" | "yo" | "ig";

export const siteConfig = site;
export const locales = site.locales as Locale[];
export const defaultLocale = site.defaultLocale as Locale;

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as string[]).includes(value);
}

/** The Intl tag for numbers, money and month names (config/site.json localeTags). Pidgin writes them the Nigerian English way. */
export function localeTag(locale: Locale): string {
  return (site.localeTags as Record<string, string>)[locale] ?? site.localeTags.en;
}

/** A partial language (config/site.json partialLocales) carries only some strings; the rest fall back to the default language. */
export function isPartialLocale(locale: Locale): boolean {
  return (site.partialLocales as string[]).includes(locale);
}

/** The short name a language shows in the header picker (config/site.json localeShort). */
export function localeShort(locale: Locale): string {
  return (site.localeShort as Record<string, string>)[locale] ?? locale.toUpperCase();
}
