import { describe, expect, it } from "vitest";
import en from "@messages/en.json";
import ms from "@messages/ms.json";
import pcm from "@messages/pcm.json";
import ha from "@messages/ha.json";
import yo from "@messages/yo.json";
import ig from "@messages/ig.json";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { isPartialLocale, localeTag, locales, siteConfig } from "@/config/site";
import { formatMessage } from "@/i18n/format";
import { formatNaira } from "@/i18n/display";
import { shotLocale, shotSrc } from "@/landing/view";
import { translate } from "@/i18n/translate";
import { safeNextPath } from "@/i18n/safe-next";

type Tree = { [key: string]: string | Tree };

function keys(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([k, v]) => (typeof v === "string" ? [prefix + k] : keys(v, `${prefix}${k}.`)));
}

function values(tree: Tree): string[] {
  return Object.values(tree).flatMap((v) => (typeof v === "string" ? [v] : values(v)));
}

describe("message catalogs", () => {
  it("have the same keys in English and Malay", () => {
    expect(keys(ms).sort()).toEqual(keys(en).sort());
  });

  it("never contain empty strings", () => {
    for (const v of [...values(en), ...values(ms)]) expect(v.trim()).not.toBe("");
  });

  it("never accuse installers (no scam / cheat / fraud wording)", () => {
    const banned = /\b(scams?|cheat(ing|s)?|fraud(ulent)?)\b/i;
    for (const v of [...values(en), ...values(ms)]) expect(v).not.toMatch(banned);
  });
});

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

function entries(tree: Tree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([k, v]) => (typeof v === "string" ? [[prefix + k, v] as [string, string]] : entries(v, `${prefix}${k}.`)));
}

describe("Pidgin (pcm), a partial catalog", () => {
  const enMap = new Map(entries(en as Tree));
  const pcmEntries = entries(pcm as Tree);

  it("is listed in config/site.json as a partial language", () => {
    expect(locales).toContain("pcm");
    expect(isPartialLocale("pcm")).toBe(true);
    expect(isPartialLocale("ms")).toBe(false);
  });

  it("only uses keys that English has", () => {
    expect(pcmEntries.map(([k]) => k).filter((k) => !enMap.has(k))).toEqual([]);
  });

  it("keeps every {placeholder} of the English string, so no value goes missing", () => {
    for (const [k, v] of pcmEntries) expect(placeholders(v), k).toEqual(placeholders(enMap.get(k) ?? ""));
  });

  it("has no empty strings and no words that accuse installers", () => {
    const banned = /\b(scams?|cheat(ing|s)?|fraud(ulent)?|thief|thieves|419)\b/i;
    for (const [k, v] of pcmEntries) {
      expect(v.trim(), k).not.toBe("");
      expect(v, k).not.toMatch(banned);
    }
  });

  it("covers the result: every check's reason, the fixes, the chart, the price parts and the disclaimer", () => {
    const pcmKeys = new Set(pcmEntries.map(([k]) => k));
    const must = [...enMap.keys()].filter((k) => /^(result\.reason|fix|chart|priceParts|disclaimer)(\.|$)/.test(k));
    expect(must.length).toBeGreaterThan(40);
    expect(must.filter((k) => !pcmKeys.has(k))).toEqual([]);
  });

  it("covers Ask FitCarry's chips, buttons and errors, and says the answer comes in English", () => {
    const pcmKeys = new Set(pcmEntries.map(([k]) => k));
    expect([...enMap.keys()].filter((k) => k.startsWith("ask.") && !pcmKeys.has(k))).toEqual([]);
    expect(translate("pcm", "meta.languageName")).toBe(translate("en", "meta.languageName"));
    expect(translate("pcm", "ask.lead")).toMatch(/English/);
  });

  it("covers the verdict, the installer questions, the sample labels and the main buttons", () => {
    const pcmKeys = new Set(pcmEntries.map(([k]) => k));
    const must = [...enMap.keys()].filter((k) => /^(verdict|questions|samples\.[abc])\./.test(k));
    must.push("landing.hero.trySample", "landing.hero.check", "home.title", "check.home.next", "check.items.next", "questionsBlock.whatsapp");
    expect(must.filter((k) => !pcmKeys.has(k))).toEqual([]);
  });

  it("falls back to English for a key it does not carry, and fills placeholders like English", () => {
    expect(translate("pcm", "verdict.dont_pay_yet")).not.toBe(translate("en", "verdict.dont_pay_yet"));
    expect(translate("pcm", "how.title")).toBe(translate("en", "how.title"));
    const text = formatMessage("pcm", "questions.nightBattery.short", { usableKwh: 2.2, nightKwh: 5.1 });
    expect(text).toContain("2.2");
    expect(text).not.toMatch(/\{\w+\}/);
  });

  it("writes money and numbers the Nigerian English way", () => {
    expect(localeTag("pcm")).toBe(localeTag("en"));
    expect(formatNaira("pcm", 1800000)).toBe(formatNaira("en", 1800000));
  });
});

// Hausa, Yoruba and Igbo (ADR 0035): the verdict banner, the installer questions and the main buttons only, labelled beta.
describe.each([
  ["ha", ha],
  ["yo", yo],
  ["ig", ig],
] as const)("%s, a short beta catalog", (locale, catalog) => {
  const enMap = new Map(entries(en as Tree));
  const list = entries(catalog as Tree);
  const own = new Set(list.map(([k]) => k));

  it("is a partial language in config/site.json, labelled beta in every switch", () => {
    expect(locales).toContain(locale);
    expect(isPartialLocale(locale)).toBe(true);
    for (const l of ["en", "ms", locale] as const) expect(translate(l, `footer.${locale}`)).toMatch(/\(beta\)$/);
  });

  it("only uses English keys, keeps every {placeholder} and has no empty or accusing strings", () => {
    const banned = /\b(scams?|cheat(ing|s)?|fraud(ulent)?|419)\b/i;
    for (const [k, v] of list) {
      expect(enMap.has(k), k).toBe(true);
      expect(placeholders(v), k).toEqual(placeholders(enMap.get(k) ?? ""));
      expect(v.trim(), k).not.toBe("");
      expect(v, k).not.toMatch(banned);
    }
  });

  it("covers the verdict banner, every installer question and the main buttons", () => {
    const must = [...enMap.keys()].filter((k) => /^(verdict|questions)\./.test(k));
    must.push("home.title", "landing.hero.trySample", "landing.hero.check", "check.items.next", "check.home.next", "questionsBlock.title", "questionsBlock.whatsapp");
    expect(must.filter((k) => !own.has(k))).toEqual([]);
  });

  it("stays short: nothing outside the beta subset, and Ask answers in English", () => {
    const allowed = /^(verdict|questions|home\.title|landing\.hero\.(trySample|check)|check\.(items|home)\.next|questionsBlock\.|footer\.)/;
    expect([...own].filter((k) => !allowed.test(k))).toEqual([]);
    expect(translate(locale, "meta.languageName")).toBe("English");
    expect(translate(locale, "how.title")).toBe(translate("en", "how.title"));
  });
});

describe("every language in config/site.json", () => {
  it("has a name in each full catalog's language switch", () => {
    for (const locale of locales) {
      expect(translate("en", `footer.${locale}`)).not.toBe(`footer.${locale}`);
      expect(translate("ms", `footer.${locale}`)).not.toBe(`footer.${locale}`);
      expect(translate(locale, `footer.${locale}`)).not.toBe(`footer.${locale}`);
    }
  });

  it("has landing pictures in public/: its own, or the default language's when config/landing.json lists none for it", () => {
    for (const locale of locales)
      for (const kind of ["phone", "desktop"] as const) expect(existsSync(join("public", shotSrc(kind, locale))), `${kind} ${locale}`).toBe(true);
    expect(shotLocale("pcm")).toBe("pcm");
    expect(shotLocale("ha")).toBe("en");
  });

  it("has an Intl tag", () => {
    for (const locale of locales) expect((siteConfig.localeTags as Record<string, string>)[locale], locale).toBeTruthy();
  });
});

describe("translate", () => {
  it("returns the string for the requested locale", () => {
    const enValue = (en as Tree).footer as Tree;
    const msValue = (ms as Tree).footer as Tree;
    expect(translate("en", "footer.language")).toBe(enValue.language);
    expect(translate("ms", "footer.language")).toBe(msValue.language);
  });

  it("returns the key when it is missing everywhere", () => {
    expect(translate("ms", "no.such.key")).toBe("no.such.key");
  });

  it("does not return a subtree for a partial key", () => {
    expect(translate("en", "footer")).toBe("footer");
  });
});

const SAFE_NEXT_CASES: [string | null, string][] = [
  ["/", "/"],
  ["/how-it-works?step=2", "/how-it-works?step=2"],
  ["//evil.example", "/"],
  ["https://evil.example", "/"],
  ["/\\evil.example", "/"],
  ["/\t/evil.example", "/"],
  ["/\n/evil.example", "/"],
  ["/\r/evil.example", "/"],
  ["/ /evil.example", "/"],
  ["/\u00a0/evil.example", "/"],
  ["/\u0000/evil.example", "/"],
  ["/about#credits", "/about#credits"],
  [null, "/"],
  ["", "/"],
  ["/.//evil.example", "/"],
  ["/%2e//evil.example", "/"],
  ["/%2E//evil.example", "/"],
  ["/a/..//evil.example", "/"],
  ["/./%2e//evil.example", "/"],
  ["/a/%2e%2e//evil.example", "/"],
  ["/./\\evil.example", "/"],
  ["/a/../how-it-works", "/how-it-works"],
];

describe("safeNextPath", () => {
  it.each(SAFE_NEXT_CASES)("%s -> %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it("never returns a scheme-relative or backslash-led path", () => {
    for (const [input] of SAFE_NEXT_CASES) {
      const out = safeNextPath(input);
      expect(out.startsWith("/")).toBe(true);
      expect(out.startsWith("//")).toBe(false);
      expect(out.startsWith("/\\")).toBe(false);
    }
  });
});
