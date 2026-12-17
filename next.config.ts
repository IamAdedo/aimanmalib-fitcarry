import type { NextConfig } from "next";
import security from "./config/security.json";
import site from "./config/site.json";

// Search indexing stays closed until launch day (ADR 0014). The switch lives in config/site.json.
const robotsHeader = site.seo.index ? [] : [{ key: "X-Robots-Tag", value: "noindex" }];
// Hardening headers on every response (ADR 0045); the values live in config/security.json.
const hardening = Object.entries(security.headers).map(([key, value]) => ({ key, value }));

// Every page that loads the catalog reads the real pairs (ADR 0059) and the real quote each pair starts from.
const pairFiles = ["./data/real-quotes/*.json", "./data/real-pairs/*.json"];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // The landing and check pages read each city's monthly sunshine and the sample quotes from data/ at run time;
  // the quote reader and Ask FitCarry read their prompts (Ask also reads the city data).
  outputFileTracingIncludes: {
    "/": ["./data/irradiance/*.json", "./data/samples/*.json", ...pairFiles],
    "/how-it-works": ["./data/irradiance/*.json", "./data/samples/*.json", ...pairFiles],
    "/about": ["./data/irradiance/*.json", "./data/samples/*.json", ...pairFiles],
    "/check": ["./data/irradiance/*.json", "./data/samples/*.json", ...pairFiles],
    "/api/extract": ["./prompts/*.md"],
    "/api/ask": ["./prompts/*.md", "./data/irradiance/*.json", "./data/samples/*.json", ...pairFiles],
  },
  async headers() {
    return [{ source: "/:path*", headers: [...hardening, ...robotsHeader] }];
  },
};

export default nextConfig;
