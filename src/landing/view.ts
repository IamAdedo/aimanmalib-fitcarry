// Formatting for the landing page: the figures from facts.ts turned into the strings the messages expect.
import landing from "@config/landing.json";
import crops from "@data/landing-crops.json";
import { defaultLocale, localeTag, type Locale } from "@/config/site";
import type { LandingFacts } from "./facts";
import type { NightFacts } from "./night";

export const landingConfig = landing;

/** The pictures in config/landing.json shots: the hero phone and one phone per step. */
export type ShotKind = "phone" | "quote" | "home" | "result";
export const shotKinds: readonly ShotKind[] = ["phone", "quote", "home", "result"];
/** The steps of "How it works", in page order; each has its own phone picture. */
export const stepKinds = landing.steps as ("quote" | "home" | "result")[];

/** A language with no pictures of its own (landing.json shots.locales) shows the default language's pictures. */
export function shotLocale(locale: Locale): Locale {
  return (landing.shots.locales as string[]).includes(locale) ? locale : defaultLocale;
}

export function shotSrc(kind: ShotKind, locale: Locale, scheme: "light" | "dark" = "light"): string {
  const shot = landing.shots[kind];
  return (scheme === "dark" ? shot.dark : shot.file).replace("{locale}", shotLocale(locale));
}

const webpSet = (png: string, widths: number[]) => widths.map((w) => `${png.replace(/\.png$/, `-${w}.webp`)} ${w}w`).join(", ");

/** The WebP copies of one landing picture (config/landing.json shots.*.webp) as a srcset, with the sizes to choose by. */
export function shotWebp(kind: ShotKind, locale: Locale, scheme: "light" | "dark" = "light"): { srcSet: string; sizes: string } {
  const { widths, sizes } = landing.shots[kind].webp;
  return { srcSet: webpSet(shotSrc(kind, locale, scheme), widths), sizes };
}

/** Everything a device frame needs to show one picture: its light and dark files, their WebP copies and the size. */
export function shotProps(kind: ShotKind, locale: Locale) {
  const { width, height } = landing.shots[kind];
  return {
    src: shotSrc(kind, locale),
    darkSrc: shotSrc(kind, locale, "dark"),
    webp: shotWebp(kind, locale),
    darkWebp: shotWebp(kind, locale, "dark"),
    width,
    height,
  };
}

/** The large crops of "What you get" (config/landing.json crops), in page order. */
export type CropKind = "verdict" | "checks" | "year";
export const cropKinds = landing.gets as CropKind[];

export function cropSrc(kind: CropKind, locale: Locale, scheme: "light" | "dark" = "light"): string {
  const crop = landing.crops[kind];
  return (scheme === "dark" ? crop.dark : crop.file).replace("{locale}", shotLocale(locale));
}

/** One crop: its files, its size, and where its numbered tabs sit (percent from the top), as measured when it was taken. */
export function cropProps(kind: CropKind, locale: Locale) {
  const { widths, sizes } = landing.crops.webp;
  const copies = (png: string) => ({ srcSet: webpSet(png, widths), sizes });
  const src = cropSrc(kind, locale);
  const darkSrc = cropSrc(kind, locale, "dark");
  const { width, height, marks } = (crops.crops as Record<string, { width: number; height: number; marks: Record<string, number> }>)[src]!;
  return {
    picture: { src, darkSrc, webp: copies(src), darkWebp: copies(darkSrc), width, height },
    marks: Object.keys(landing.crops[kind].marks).map((id) => ({ id, top: marks[id]! })),
  };
}

/** "June–July 2022" from two "YYYY-MM" months, in the page's language; the year is written once when both share it. */
export function monthSpan(from: string, to: string, tag: string): string {
  const at = (ym: string) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 15));
  const month = new Intl.DateTimeFormat(tag, { month: "long", timeZone: "UTC" });
  const full = new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" });
  if (from === to) return full.format(at(from));
  if (from.slice(0, 4) === to.slice(0, 4)) return `${month.format(at(from))}–${full.format(at(to))}`;
  return `${full.format(at(from))}–${full.format(at(to))}`;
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
    study: {
      capacity: n(facts.study.capacityPercent, 1),
      sample: facts.study.sample,
      anyProblem: n(facts.study.anyProblemPercent, 0),
      place: facts.study.place,
      fieldwork: monthSpan(facts.study.fieldwork.from, facts.study.fieldwork.to, tag),
      authors: new Intl.ListFormat(tag, { style: "long", type: "conjunction" }).format(facts.study.authors),
      journal: facts.study.journal,
      year: String(facts.study.year),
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

/** "One night": the row's figures and the formatters its bars use. Naira are rounded to the nearest hundred (the bill for
 *  a whole night is an estimate, not a receipt); hours to one decimal. */
export function nightParams(night: NightFacts, facts: LandingFacts, locale: Locale) {
  const tag = localeTag(locale);
  const one = new Intl.NumberFormat(tag, { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
  const hours = (h: number) => one.format(Math.round(h * 10) / 10);
  const naira = (amount: number) => whole.format(Math.round(amount / 100) * 100);
  const generatorOnly = night.lines.find((l) => l.id === "generator");
  return {
    hours,
    naira,
    row: {
      full: naira(generatorOnly?.naira ?? 0),
      hours: hours(night.scaleHours),
      kva: whole.format(night.kva),
      cost: whole.format(Math.round(night.nairaPerHour / 10) * 10),
      period: facts.petrol.period,
      samples: night.lines.length - 1,
    },
  };
}
