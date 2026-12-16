import type { MetadataRoute } from "next";

/** The part of config/site.json the search switch reads (ADR 0014). */
export interface SearchSite {
  url: string;
  seo: { index: boolean; pages: string[] };
}

// Never "Disallow: /": link-preview crawlers (WhatsApp, Facebook, X) obey robots.txt (ADR 0014).
// Indexing is closed by the X-Robots-Tag header and robots meta until seo.index is true; then robots.txt names the sitemap.
export function robotsFor(site: SearchSite): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/" }], sitemap: site.seo.index ? `${site.url}/sitemap.xml` : undefined };
}

/** The public pages in config/site.json seo.pages. Shared checks (/s/<id>) are somebody's own quote and never listed (ADR 0022). */
export function sitemapFor(site: SearchSite): MetadataRoute.Sitemap {
  return site.seo.pages.map((path) => ({ url: new URL(path, site.url).toString() }));
}
