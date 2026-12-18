import type { Metadata, Viewport } from "next";
import { bodyFont, digitsFont, displayFont } from "./fonts";
import { brandColors, brandStyle } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { OfflineReady } from "@/components/OfflineReady";
import { getLocale } from "@/i18n/locale";
import { offlineEnabled } from "@/offline/settings";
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

// The page follows the device scheme on the paper sheets (ADR 0033); the night bar is the same in both.
export const viewport: Viewport = { themeColor: brandColors.night, colorScheme: "light dark" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${displayFont.variable} ${bodyFont.variable} ${digitsFont.variable}`} style={brandStyle()}>
      <body>
        {children}
        <OfflineReady enabled={offlineEnabled} />
      </body>
    </html>
  );
}
