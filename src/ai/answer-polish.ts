// The last step before an Ask FitCarry answer reaches the buyer (config/limits.json ask.polish). It runs after the number
// guard, so the guard still reads the model's own figures, and it changes how numbers are written, never which: whole
// numbers get the page language's thousands separators ("2160000" → "2,160,000"), and the model's name for the calculator
// ("the engine") becomes the product's name. Pure, so it is unit-tested.
import limits from "@config/limits.json";
import { localeTag, type Locale } from "@/config/site";

type Polish = { groupFrom: number; keepYears: number[]; names: Partial<Record<Locale, Record<string, string>>> };
const polish = limits.ask.polish as Polish;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A run of digits with no separator, decimal point or digit-word around it. */
const BARE = /(?<![\d.,]|\p{L})\d+(?![\d]|[.,]\d)/gu;

/** Writes every bare whole number of `from` or more with the language's separators; a four-digit year is left alone. */
export function groupThousands(text: string, locale: Locale, settings: Pick<Polish, "groupFrom" | "keepYears"> = polish): string {
  const format = new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 0, useGrouping: true });
  const [first = 0, last = -1] = settings.keepYears;
  return text.replace(BARE, (raw, at: number) => {
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < settings.groupFrom) return raw;
    const money = text[at - 1] === "₦" || text.slice(Math.max(0, at - 2), at) === "₦ ";
    if (raw.length === 4 && value >= first && value <= last && !money && !/^\s?(?:k?W|k?Wh|kVA|VA|Ah|V)\b/.test(text.slice(at + 4))) return raw;
    return format.format(value);
  });
}

/** Swaps the model's words for the calculator for the product's name, in the order listed (longer phrases first). */
export function plainNames(text: string, locale: Locale, names: Polish["names"] = polish.names): string {
  let out = text;
  for (const [from, to] of Object.entries(names[locale] ?? names.en ?? {})) {
    out = out.replace(new RegExp(`(?<!\\p{L})${escape(from)}(?!\\p{L})`, "giu"), to);
  }
  return out;
}

export function polishAnswer(text: string, locale: Locale): string {
  return groupThousands(plainNames(text, locale), locale);
}
