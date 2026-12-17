import type { MetadataRoute } from "next";
import { brandColors } from "@/config/brand";
import { appIcons, manifestIconPath } from "@/config/icons";
import { defaultLocale, localeTag, siteConfig } from "@/config/site";
import { translate } from "@/i18n/translate";

/** The web app manifest at /manifest.webmanifest (ADR 0061): name and description from the default language's messages,
 *  colours from config/brand.json, how it opens and the icons from config/site.json app. */
export default function manifest(): MetadataRoute.Manifest {
  const locale = defaultLocale;
  return {
    name: translate(locale, "meta.title"),
    short_name: translate(locale, "brand.name"),
    description: translate(locale, "meta.description"),
    lang: localeTag(locale),
    start_url: siteConfig.app.startUrl,
    display: siteConfig.app.display as MetadataRoute.Manifest["display"],
    background_color: brandColors.night,
    theme_color: brandColors.night,
    icons: appIcons.manifest.map((size) => ({ src: manifestIconPath(size), sizes: `${size}x${size}`, type: "image/png", purpose: "any" })),
  };
}
