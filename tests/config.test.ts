import { describe, expect, it } from "vitest";
import site from "@config/site.json";
import brand from "@config/brand.json";
import limits from "@config/limits.json";
import model from "@config/model.json";

// These tests lock the SHAPE of the configuration, not the values an operator may tune.
describe("config/site.json", () => {
  it("lists the default locale among the locales", () => {
    expect(site.locales).toContain(site.defaultLocale);
  });

  it("puts the default language first and every language of Nigeria before the others", () => {
    expect(site.locales[0]).toBe(site.defaultLocale);
    const tags = site.localeTags as Record<string, string>;
    const nigerian = site.locales.map((locale) => tags[locale]?.endsWith("-NG") ?? false);
    expect(nigerian).toEqual([...nigerian].sort((a, b) => Number(b) - Number(a)));
    expect(nigerian).toContain(false);
  });

  it("has a boolean search-index switch", () => {
    expect(typeof site.seo.index).toBe("boolean");
  });

  it("has an absolute https URL", () => {
    expect(new URL(site.url).protocol).toBe("https:");
  });
});

describe("config/brand.json", () => {
  it("defines every colour as a 6-digit hex value", () => {
    for (const value of Object.values(brand.color)) expect(value).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });
});

describe("config/limits.json", () => {
  it("keeps every limit a positive number", () => {
    const numbers = [
      limits.perIpPerDay.extract,
      limits.perIpPerDay.ask,
      limits.costUsd.daily,
      limits.costUsd.total,
      limits.costUsd.build,
      limits.upload.maxBytes,
      limits.upload.maxPdfPages,
      limits.upload.maxTextChars,
      limits.retentionDays.share,
      limits.retentionDays.extractCache,
    ];
    for (const n of numbers) expect(n).toBeGreaterThan(0);
  });

  it("keeps the daily cost cap at or below the total cap", () => {
    expect(limits.costUsd.daily).toBeLessThanOrEqual(limits.costUsd.total);
    expect(limits.costUsd.build).toBeLessThanOrEqual(limits.costUsd.total);
  });

  it("has a valid end date for the total cap", () => {
    expect(Number.isNaN(Date.parse(limits.costUsd.totalUntil))).toBe(false);
  });
});

describe("config/model.json", () => {
  it("names a model and an effort for each AI task", () => {
    expect(model.model).toMatch(/\S/);
    expect(model.tasks.extract.effort).toMatch(/\S/);
    expect(model.tasks.ask.effort).toMatch(/\S/);
  });

  it("uses adaptive thinking", () => {
    expect(model.thinking).toBe("adaptive");
  });
});

describe("content security policy", async () => {
  const { buildCsp } = await import("@/security/csp");

  it("puts the request nonce into script-src and never allows inline scripts", () => {
    const csp = buildCsp("abc123");
    const script = csp.split("; ").find((d) => d.startsWith("script-src "));
    expect(script).toContain("'nonce-abc123'");
    expect(script).not.toContain("'unsafe-inline'");
    expect(script).not.toContain("'unsafe-eval'");
  });

  it("denies framing and plugins", () => {
    const csp = buildCsp("n");
    expect(csp).toMatch(/frame-ancestors 'none'/);
    expect(csp).toMatch(/object-src 'none'/);
  });

  it("adds dev-only sources only in development", () => {
    expect(buildCsp("n", true)).toContain("'unsafe-eval'");
  });
});

describe("hardening headers (ADR 0045)", async () => {
  const { default: nextConfig } = await import("../next.config");
  const security = (await import("@config/security.json")).default as { headers?: Record<string, string> };

  it("sends every header in config/security.json on every path", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const everyPath = rules.find((r) => r.source === "/:path*");
    const sent = Object.fromEntries((everyPath?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]));
    expect(Object.keys(security.headers ?? {}).length).toBeGreaterThan(0);
    for (const [key, value] of Object.entries(security.headers ?? {})) expect(sent[key.toLowerCase()]).toBe(value);
  });

  it("stops browsers guessing file types and keeps the site on HTTPS", () => {
    const keys = Object.keys(security.headers ?? {}).map((k) => k.toLowerCase());
    expect(keys).toEqual(expect.arrayContaining(["x-content-type-options", "strict-transport-security", "referrer-policy"]));
    expect(security.headers?.["X-Content-Type-Options"]).toBe("nosniff");
  });
});
