import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import site from "@config/site.json";
import { robotsFor, sitemapFor } from "@/seo";

// Both positions of the launch-day switch (ADR 0014), so flipping config/site.json seo.index cannot break robots.txt or the sitemap.
const closed = { url: "https://example.test", seo: { index: false, pages: ["/", "/about"] } };
const open = { ...closed, seo: { ...closed.seo, index: true } };

describe("search switch", () => {
  it("never disallows the whole site, open or closed", () => {
    for (const s of [closed, open]) {
      const rules = [robotsFor(s).rules].flat();
      expect(rules.every((rule) => rule.disallow === undefined)).toBe(true);
      expect(rules[0]?.allow).toBe("/");
    }
  });

  it("names the sitemap only when indexing is open", () => {
    expect(robotsFor(closed).sitemap).toBeUndefined();
    expect(robotsFor(open).sitemap).toBe("https://example.test/sitemap.xml");
  });

  it("lists each configured page as an absolute URL on the site", () => {
    expect(sitemapFor(open).map((entry) => entry.url)).toEqual(["https://example.test/", "https://example.test/about"]);
  });
});

describe("config/site.json seo.pages", () => {
  it("lists distinct root-relative public paths, the home page first, never a shared check", () => {
    const pages = site.seo.pages;
    expect(pages[0]).toBe("/");
    expect(new Set(pages).size).toBe(pages.length);
    for (const path of pages) {
      expect(path.startsWith("/") && !path.startsWith("//")).toBe(true);
      expect(path.startsWith("/s/")).toBe(false);
      expect(path.startsWith("/api")).toBe(false);
    }
  });

  it("names only pages the app has, so the sitemap never lists a 404", () => {
    for (const path of site.seo.pages) {
      expect(existsSync(new URL(`../src/app${path === "/" ? "" : path}/page.tsx`, import.meta.url)), path).toBe(true);
    }
  });
});
