import type { Metadata, Viewport } from "next";
import { bodyFont, displayFont } from "./fonts";
import { brandColors, brandStyle } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { getLocale } from "@/i18n/locale";
import { translate } from "@/i18n/translate";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const title = translate(locale, "meta.title");
  const description = translate(locale, "meta.description");
  return {
    metadataBase: new URL(siteConfig.url),
    title,
    description,
    robots: siteConfig.seo.index ? undefined : { index: false, follow: true },
    openGraph: { title, description, siteName: siteConfig.name, type: "website", url: "/" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export const viewport: Viewport = { themeColor: brandColors.night };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${displayFont.variable} ${bodyFont.variable}`} style={brandStyle()}>
      <body>{children}</body>
    </html>
  );
}
