// The landing and README pictures are real captures of the live site. When the fonts or colour tokens change, old pictures
// keep showing the old look (ADR 0033: «4,Ø00 W» stayed in the hero picture after the digits were fixed). This test binds
// the pictures to the font and colour files of the deploy they were taken from (data/screenshots.json, written by
// scripts/readme-shots.ts) and fails when those files change without new pictures.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import landing from "@config/landing.json";
import site from "@config/site.json";
import watched from "@config/screenshots.json";
import { cropKinds, cropSrc, shotKinds, shotLocale, shotSrc } from "@/landing/view";
import type { Locale } from "@/config/site";

const root = process.cwd();
const record = JSON.parse(readFileSync(join(root, "data", "screenshots.json"), "utf8")) as {
  commit: string;
  inputs: Record<string, string>;
  pictures: string[];
};
const sha256 = (file: string) => createHash("sha256").update(readFileSync(join(root, file))).digest("hex");

describe("screenshots match the current fonts and colours", () => {
  it("records every watched file", () => {
    expect(Object.keys(record.inputs).sort()).toEqual([...watched.inputs].sort());
    expect(record.commit).toMatch(/^[0-9a-f]{7,40}$/);
  });

  it.each(watched.inputs)("%s is unchanged since the pictures were taken (else deploy and run scripts/readme-shots.ts)", (file) => {
    expect(sha256(file)).toBe(record.inputs[file]);
  });

  it("lists every landing picture, light and dark, for each language, and the README pictures", () => {
    const expected = [...new Set(site.locales.map((locale) => shotLocale(locale as Locale)))].flatMap((locale) =>
      (["light", "dark"] as const).flatMap((scheme) =>
        [...shotKinds.map((kind) => shotSrc(kind, locale as Locale, scheme)), ...cropKinds.map((kind) => cropSrc(kind, locale as Locale, scheme))].map((src) => `public${src}`),
      ),
    );
    expected.push("docs/media/result-desktop.png", "docs/media/result-phone.png");
    expect([...record.pictures].sort()).toEqual(expected.sort());
  });

  it("has every dark picture at the configured size", () => {
    for (const locale of site.locales)
      for (const kind of shotKinds) {
        const file = join(root, "public", shotSrc(kind, locale as Locale, "dark"));
        expect(existsSync(file)).toBe(true);
        const png = readFileSync(file);
        expect(png.readUInt32BE(16)).toBe(landing.shots[kind].width);
        expect(png.readUInt32BE(20)).toBe(landing.shots[kind].height);
        expect(png.byteLength).toBeLessThan(300 * 1024);
      }
  });
});
