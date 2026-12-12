import type { NextConfig } from "next";
import site from "./config/site.json";

// Search indexing stays closed until launch day (ADR 0014). The switch lives in config/site.json.
const robotsHeader = site.seo.index ? [] : [{ key: "X-Robots-Tag", value: "noindex" }];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // The check page reads each city's monthly sunshine from data/irradiance at run time; the quote reader reads its prompt.
  outputFileTracingIncludes: { "/check": ["./data/irradiance/*.json"], "/api/extract": ["./prompts/*.md"] },
  async headers() {
    return robotsHeader.length ? [{ source: "/:path*", headers: robotsHeader }] : [];
  },
};

export default nextConfig;
