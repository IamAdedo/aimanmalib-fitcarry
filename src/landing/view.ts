// Formatting for the landing page: the figures from facts.ts turned into the strings the messages expect.
import landing from "@config/landing.json";
import { defaultLocale, localeTag, type Locale } from "@/config/site";
import type { LandingFacts } from "./facts";

export const landingConfig = landing;


/** A language with no pictures of its own (landing.json shots.locales) shows the default language's pictures. */
export function shotLocale(locale: Locale): Locale {
  return (landing.shots.locales as string[]).includes(locale) ? locale : defaultLocale;
}

export function shotSrc(kind: "phone" | "desktop", locale: Locale, scheme: "light" | "dark" = "light"): string {
  const shot = landing.shots[kind];
  return (scheme === "dark" ? shot.dark : shot.file).replace("{locale}", shotLocale(locale));
}

/** The WebP copies of one landing picture (config/landing.json shots.*.webp) as a srcset, with the sizes to choose by. */
export function shotWebp(kind: "phone" | "desktop", locale: Locale, scheme: "light" | "dark" = "light"): { srcSet: string; sizes: string } {
  const { widths, sizes } = landing.shots[kind].webp;
  const png = shotSrc(kind, locale, scheme);
  return { srcSet: widths.map((w) => `${png.replace(/\.png$/, `-${w}.webp`)} ${w}w`).join(", "), sizes };
}

export function factParams(facts: LandingFacts, locale: Locale) {
  const tag = localeTag(locale);
  const n = (value: number, digits: number) =>
    new Intl.NumberFormat(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  const month = (index: number) => new Intl.DateTimeFormat(tag, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, index, 15)));
  return {
    access: { people: n(facts.access.withoutMillions, 0), share: n(facts.access.percentWithout, 1), year: String(facts.access.year), publisher: facts.access.publisher },
    petrol: { price: n(facts.petrol.nairaPerLitre, 2), period: facts.petrol.period, publisher: facts.petrol.publisher },
    generator: {
      cost: n(Math.round(facts.generator.nairaPerHour / 10) * 10, 0),
      kva: n(facts.generator.kva, 0),
      litres: n(facts.generator.litresPerHour, 1),
      models: facts.generator.models,
      period: facts.petrol.period,
    },
    season: {
      drop: facts.season.dropPercent,
      city: facts.season.city,
      dull: month(facts.season.dullMonth),
      bright: month(facts.season.brightMonth),
      years: facts.season.years,
    },
    data: {
      cities: facts.counts.cities,
      appliances: facts.counts.appliances,
      years: facts.season.years,
      models: facts.generator.models,
      publisher: facts.petrol.publisher,
      period: facts.petrol.period,
    },
  };
}
