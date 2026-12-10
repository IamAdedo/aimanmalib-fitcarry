import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

// Never "Disallow: /": link-preview crawlers (WhatsApp, Facebook, X) obey robots.txt (ADR 0014).
// Indexing is closed by the X-Robots-Tag header and robots meta until config/site.json seo.index is true.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/" }], sitemap: siteConfig.seo.index ? `${siteConfig.url}/sitemap.xml` : undefined };
}
