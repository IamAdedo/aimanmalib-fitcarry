import type { Metadata } from "next";
import type { Locale } from "@/config/site";
import { translate } from "@/i18n/translate";

/** Title, description and preview text of a reading page; the preview picture and robots rule come from the root layout. */
export function storyMetadata(locale: Locale, group: "method" | "about", path: string): Metadata {
  const title = translate(locale, `${group}.metaTitle`);
  const description = translate(locale, `${group}.metaDescription`);
  return {
    title,
    description,
    openGraph: { title, description, type: "article", url: path, images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title, description },
  };
}
