import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { brandColors } from "@/config/brand";
import { defaultLocale, siteConfig } from "@/config/site";
import { translate } from "@/i18n/translate";

// Link-preview card (WhatsApp, X, Facebook). Rendered once at build time; colours and words come from
// config/brand.json and messages/en.json. Kept far below the 300 KB limit link previews tolerate.
export const alt = translate(defaultLocale, "meta.title");
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SUN = 360;

// The card uses the site's own faces (ADR 0012): Bricolage Grotesque Bold for the headline, Atkinson Hyperlegible for the
// line under it. Satori cannot read woff2 or variable fonts, so the static woff files from the same npm packages are used.
const fontFile = (name: string) => readFile(join(process.cwd(), "node_modules/@fontsource", name));

export default async function OpengraphImage() {
  const [display, body] = await Promise.all([
    fontFile("bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff"),
    fontFile("atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff"),
  ]);
  const { night, sun, paper } = brandColors;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: night, position: "relative", fontFamily: "Bricolage" }}>
        <div style={{ display: "flex", flexDirection: "column", padding: "72px 80px 0", maxWidth: 760 }}>
          <div style={{ fontSize: 34, color: sun, fontWeight: 700 }}>{siteConfig.name}</div>
          <div style={{ marginTop: 28, fontSize: 72, lineHeight: 1.05, color: paper, fontWeight: 700, letterSpacing: -1.5 }}>
            {translate(defaultLocale, "home.title")}
          </div>
          <div style={{ marginTop: 24, fontSize: 34, color: paper, opacity: 0.8, fontFamily: "Atkinson" }}>
            {translate(defaultLocale, "home.subtitle")}
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            right: 96,
            bottom: 120,
            width: SUN,
            height: SUN / 2,
            background: sun,
            borderTopLeftRadius: SUN / 2,
            borderTopRightRadius: SUN / 2,
          }}
        />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 108, height: 12, background: paper }} />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Bricolage", data: display, weight: 700, style: "normal" },
        { name: "Atkinson", data: body, weight: 400, style: "normal" },
      ],
    },
  );
}
