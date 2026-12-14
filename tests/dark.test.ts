// Dark scheme (ADR 0033): the paper sheets swap to config/brand.json "dark" under prefers-color-scheme: dark. These
// tests compute contrast from the config itself, so a token an operator changes is checked, not a copied number.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import brand from "@config/brand.json";
import { brandStyle } from "@/config/brand";
import { contrast, hex, mix } from "./support/contrast";

const app = join(__dirname, "..", "src", "app");
const css = (f: string) => readFileSync(join(app, f), "utf8");
const AA = 4.5;

describe("dark colour set", () => {
  const d = Object.fromEntries(Object.entries(brand.dark).map(([k, v]) => [k, hex(v)])) as Record<keyof typeof brand.dark, ReturnType<typeof hex>>;
  const tones = [d.pass, d.warn, d.fail];

  it("names a dark value for every sheet colour it swaps, as 6-digit hex", () => {
    expect(Object.keys(brand.dark).sort()).toEqual(["fail", "lift", "night", "paper", "pass", "warn"]);
    for (const v of Object.values(brand.dark)) expect(v).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it("keeps ink, soft ink and field text at AA on the dark sheet", () => {
    const field = mix(d.lift, 0.7, d.paper);
    for (const [ink, ground] of [
      [d.night, d.paper],
      [mix(d.night, 0.72, d.paper), d.paper], // --sheet-ink-soft
      [mix(d.night, 0.74, d.paper), d.paper], // --paper-ink-soft
      [d.night, field],
      [d.paper, d.night], // selected presets and done steps: paper on night
    ] as const) {
      expect(contrast(ink, ground)).toBeGreaterThanOrEqual(AA);
    }
  });

  it("keeps status words at AA as text on the sheet and as a band under sheet-coloured text", () => {
    for (const t of tones) {
      expect(contrast(t, d.paper)).toBeGreaterThanOrEqual(AA);
      expect(contrast(d.paper, t)).toBeGreaterThanOrEqual(AA);
    }
  });

  it("keeps text on the sun at AA in both schemes (it is the brand night, never the swapped ink)", () => {
    expect(contrast(hex(brand.color.night), hex(brand.color.sun))).toBeGreaterThanOrEqual(AA);
    const globals = css("globals.css");
    expect(globals).toMatch(/--on-sun:\s*var\(--brand-night\)/);
    for (const f of ["globals.css", "landing.css", "check/check.css", "check/ask.css", "check/result.css", "check/reader.css"]) {
      const rules = css(f).split("}");
      const sunText = rules.filter((r) => /background:\s*var\(--color-sun\);/.test(r) && /\bcolor:\s*var\(--color-night\)/.test(r));
      expect(sunText, f).toEqual([]);
    }
  });
});

describe("dark scheme wiring", () => {
  const globals = css("globals.css");
  const block = globals.slice(globals.indexOf("@media (prefers-color-scheme: dark)"));

  it("swaps every dark colour on the paper sheets inside a prefers-color-scheme block", () => {
    expect(globals).toContain("@media (prefers-color-scheme: dark)");
    for (const name of Object.keys(brand.dark)) expect(block).toContain(`--color-${name}: var(--dark-${name})`);
    expect(block).toMatch(/\.paper,\s*html \.sheet__paper \{/);
  });

  it("exposes the dark set and the fixed light set as custom properties", () => {
    const vars = brandStyle() as Record<string, string>;
    for (const [name, value] of Object.entries(brand.dark)) expect(vars[`--dark-${name}`]).toBe(value);
    for (const [name, value] of Object.entries(brand.color)) expect(vars[`--brand-${name}`]).toBe(value);
  });

  it("mixes no colour literals into the sheet tints, so the field follows the scheme", () => {
    expect(css("check/check.css")).not.toMatch(/color-mix\([^)]*\b(white|black)\b/);
  });

  it("evaluates the sheet tints on the sheet itself, where the dark swap happens", () => {
    expect(css("check/check.css")).toMatch(/\.sheet,\s*\.sheet__paper,\s*\.ask \{\s*--sheet-ink/);
    expect(css("landing.css")).toMatch(/\.landing,\s*\.paper \{\s*--paper-ink/);
  });

  it("declares both schemes to the browser", () => {
    expect(readFileSync(join(app, "layout.tsx"), "utf8")).toMatch(/colorScheme: "light dark"/);
  });
});

describe("numerals", () => {
  it("takes digits from the display face (open zero) and everything else from the body face", () => {
    const fonts = readFileSync(join(app, "fonts.ts"), "utf8");
    expect(fonts).toMatch(/variable: "--font-digits"[\s\S]*unicode-range", value: "U\+0030-0039"/);
    expect(fonts).toMatch(/digitsFont[\s\S]*adjustFontFallback: false/);
    expect(css("globals.css")).toMatch(/font-family: var\(--font-digits\), var\(--font-body\)/);
  });
});
