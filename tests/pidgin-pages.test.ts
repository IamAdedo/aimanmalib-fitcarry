// Pidgin on the landing page, the home step and the quote step (ADR 0063): every string a visitor reads there is in
// messages/pcm.json, except the real-quotes title, which stays in English because it spells the count in English words
// (tests/landing-quotes.test.ts). Red before ADR 0063, when those pages fell back to English.
import { describe, expect, it } from "vitest";
import en from "@messages/en.json";
import pcm from "@messages/pcm.json";
import site from "@config/site.json";
import { formatMessage } from "@/i18n/format";
import { isPartialLocale, localeShort, locales } from "@/config/site";

type Tree = { [key: string]: string | Tree };
const flat = (tree: Tree, prefix = ""): string[] =>
  Object.entries(tree).flatMap(([k, v]) => (typeof v === "string" ? [prefix + k] : flat(v, `${prefix}${k}.`)));

const enKeys = flat(en as Tree);
const pcmKeys = new Set(flat(pcm as Tree));
const pages = /^(landing|home|samples|appliance|footer|check\.(home|items|reader|result))\./;
const english = /^(landing\.quotes\.title|landing\.quotes\.titleByCount\.)/;

describe("Pidgin pages", () => {
  it("carries every landing, home and quote-step string", () => {
    const missing = enKeys.filter((k) => pages.test(k) && !english.test(k) && !pcmKeys.has(k));
    expect(missing).toEqual([]);
  });

  it("is still partial and labelled beta, and claims no native speaker", () => {
    expect(isPartialLocale("pcm")).toBe(true);
    expect(pcmKeys.size).toBeLessThan(enKeys.length);
    expect(formatMessage("pcm", "footer.pcm")).toMatch(/beta/i);
    const text = JSON.stringify(pcm);
    expect(text).not.toMatch(/native speaker (has |have )?(checked|read|reviewed)/i);
  });

  it("gives every language a short name for the header picker", () => {
    for (const locale of locales) expect(localeShort(locale)).toBe((site.localeShort as Record<string, string>)[locale]);
    expect(Object.keys(site.localeShort).sort()).toEqual([...site.locales].sort());
  });
});
