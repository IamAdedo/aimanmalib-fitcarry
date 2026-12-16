import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { robotsFor } from "@/seo";

export default function robots(): MetadataRoute.Robots {
  return robotsFor(siteConfig);
}
