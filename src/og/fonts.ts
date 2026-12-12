// Server only. The site's own faces for next/og cards (ADR 0012): Bricolage Grotesque Bold for headlines, Atkinson
// Hyperlegible for lines under them. Satori cannot read woff2 or variable fonts, so the static woff files are used.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const fontFile = (name: string) => readFile(join(process.cwd(), "node_modules/@fontsource", name));

export async function cardFonts() {
  const [display, displayExt, body, bodyExt] = await Promise.all([
    fontFile("bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff"),
    fontFile("bricolage-grotesque/files/bricolage-grotesque-latin-ext-700-normal.woff"),
    fontFile("atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff"),
    fontFile("atkinson-hyperlegible/files/atkinson-hyperlegible-latin-ext-400-normal.woff"),
  ]);
  // The latin-ext files carry the naira sign (U+20A6); Satori falls back to them glyph by glyph.
  return [
    { name: "Bricolage", data: display, weight: 700 as const, style: "normal" as const },
    { name: "Atkinson", data: body, weight: 400 as const, style: "normal" as const },
    { name: "BricolageExt", data: displayExt, weight: 700 as const, style: "normal" as const },
    { name: "AtkinsonExt", data: bodyExt, weight: 400 as const, style: "normal" as const },
  ];
}
