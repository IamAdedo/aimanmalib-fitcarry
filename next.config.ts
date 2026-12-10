import type { NextConfig } from "next";
import site from "./config/site.json";

// Search indexing stays closed until launch day (ADR 0014). The switch lives in config/site.json.
const robotsHeader = site.seo.index ? [] : [{ key: "X-Robots-Tag", value: "noindex" }];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return robotsHeader.length ? [{ source: "/:path*", headers: robotsHeader }] : [];
  },
};

export default nextConfig;
