import { expect, test } from "@playwright/test";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import site from "../config/site.json";

test("health endpoint answers ok", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect((await response.json()).status).toBe("ok");
});

test("home renders in English with no horizontal scroll", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.home.title);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("language switch moves to Malay and back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: ms.footer.ms }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.home.title);
  await page.getByRole("link", { name: en.footer.en }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("search indexing follows the launch switch and previews are always allowed", async ({ request }) => {
  // config/site.json seo.index is false during the build and switched to true on launch day (ADR 0014).
  const home = await request.get("/");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).not.toMatch(/Disallow:\s*\/\s*$/m);
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  for (const path of site.seo.pages) expect(await sitemap.text()).toContain(`<loc>${new URL(path, site.url)}</loc>`);
  if (site.seo.index) {
    expect(home.headers()["x-robots-tag"] ?? "").not.toContain("noindex");
    expect(robots).toContain(`Sitemap: ${site.url}/sitemap.xml`);
  } else {
    expect(home.headers()["x-robots-tag"]).toContain("noindex");
    expect(robots).not.toContain("Sitemap:");
  }
});

test("language switch never redirects off-site", async ({ request }) => {
  for (const next of ["/%09/evil.example", "/%0A/evil.example", "//evil.example", "https://evil.example"]) {
    const response = await request.get(`/lang/en?next=${next}`, { maxRedirects: 0 });
    expect(response.status()).toBe(303);
    expect(response.headers()["location"]).toBe("/");
  }
});

test("brand link meets the 44px touch target", async ({ page }) => {
  await page.goto("/");
  const box = await page.locator(".wordmark").boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test("link previews get an absolute og:image under 300 KB", async ({ page, request }) => {
  await page.goto("/");
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toMatch(/^https:\/\//);
  expect(await page.locator('meta[name="twitter:card"]').getAttribute("content")).toBe("summary_large_image");
  // The absolute URL points at the public host; fetch the same path from the server under test.
  const res = await request.get(new URL(og!).pathname + new URL(og!).search);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
  expect((await res.body()).byteLength).toBeLessThan(300 * 1024);
});

test("pages send a strict CSP and the home page breaks none of it", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Content-Security-Policy/i.test(message.text())) violations.push(message.text());
  });
  const response = await page.goto("/");
  const csp = response?.headers()["content-security-policy"] ?? "";
  expect(csp).toMatch(/default-src 'self'/);
  expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+'/);
  expect(csp).toMatch(/frame-ancestors 'none'/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(violations).toEqual([]);
});

test("landing tells the story: real result in a phone frame, both buttons, at least six sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: en.landing.hero.trySample }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: en.landing.hero.check }).first()).toBeVisible();
  const phone = page.locator(".device--phone img");
  await expect(phone).toBeVisible();
  expect(await phone.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  expect(await page.locator("h2").count()).toBeGreaterThanOrEqual(6);
  for (const id of ["how", "samples", "what", "why", "data", "faq", "limits"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
  // Problem before product: the first chapter heading is "Why it matters", then "How it works".
  const titles = await page.locator(".paper h2").allInnerTexts();
  expect(titles.indexOf(en.landing.why.title)).toBe(0);
  expect(titles.indexOf(en.landing.how.title)).toBe(1);
  await expect(page.locator(".hero__audience")).toContainText("families in Nigeria");
  for (const img of await page.locator(".reading img").all()) {
    await img.scrollIntoViewIfNeeded();
    expect(await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
});

test("landing has no sideways scroll at 320 px and every control is a 44 px target", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("a, button, summary")]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && (r.height < 44 || r.width < 44)).length,
  );
  expect(small).toBe(0);
});

test("the hero sample button opens sample A on its result", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: en.landing.hero.trySample }).first().click();
  await page.waitForURL(/\/check\?step=result$/);
  await expect(page.locator("article.card").first()).toBeVisible();
});
