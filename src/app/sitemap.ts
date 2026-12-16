import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { sitemapFor } from "@/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapFor(siteConfig);
}
