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

describe("safeNextPath", () => {
  it.each([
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
  ])("%s -> %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });
});
