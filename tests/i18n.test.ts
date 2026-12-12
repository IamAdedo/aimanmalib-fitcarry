import { describe, expect, it } from "vitest";
import en from "@messages/en.json";
import ms from "@messages/ms.json";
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
