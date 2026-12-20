import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import site from "../config/site.json";
import landing from "../config/landing.json";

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
  const phone = page.locator(".stage .device--phone img");
  await expect(phone).toBeVisible();
  expect(await phone.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  expect(await page.locator("h2").count()).toBeGreaterThanOrEqual(6);
  for (const id of ["how", "samples", "what", "why", "data", "faq", "limits"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
  // Evidence and problem before product: the five real quotes first (ADR 0050), then "Why it matters", then "How it works".
  const titles = await page.locator(".paper h2").allInnerTexts();
  expect(titles[0]).toMatch(/^We checked (\w+|\d+) real quotes?$/);
  expect(titles.indexOf(en.landing.why.title)).toBe(1);
  expect(titles.indexOf(en.landing.how.title)).toBe(2);
  await expect(page.locator(".hero__audience")).toContainText("families in Nigeria");
  // Every step of "How it works" shows its own screen, and they stand level when the steps sit side by side.
  const steps = page.locator(".how-steps__item");
  await expect(steps).toHaveCount(landing.steps.length);
  const seen = new Set<string>();
  for (const img of await page.locator(".how-steps img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    // Decoded with the page: WebKit leaves an async picture blank in a capture taken before it is scrolled to.
    await expect(img).toHaveAttribute("decoding", "sync");
    seen.add(await img.evaluate((el: HTMLImageElement) => el.currentSrc));
  }
  expect(seen.size).toBe(landing.steps.length + 1);
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    const tops = await page.locator(".how-steps .device--phone").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
  }
});

test("We checked five real quotes: one slip per public quote, each with its answer, total, reason, link and filled gaps", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#quotes");
  const files = readdirSync("data/real-quotes").filter((f) => f.endsWith(".json")).length;
  const slips = section.locator(".realq__slip");
  await expect(slips).toHaveCount(files);
  const tally = await section.locator(".realq__n").allInnerTexts();
  expect(tally.map((x) => Number(x.split(" ")[0])).reduce((a, b) => a + b, 0)).toBe(files);
  for (const slip of await slips.all()) {
    await expect(slip.locator(".realq__verdict")).toHaveText(new RegExp(Object.values(en.verdict).join("|")));
    await expect(slip.locator(".realq__price")).toHaveText(/^₦[\d,]+$/);
    await expect(slip.locator(".realq__reason")).toBeVisible();
    await expect(slip.locator(".realq__from a")).toHaveAttribute("href", /^https:\/\//);
    await slip.locator(".realq__gaps summary").click();
    await expect(slip.locator(".realq__assumed li").first()).toBeVisible();
  }
  // Opened, the slips still fit a 320 px phone.
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const wide = await slips.evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).length);
  expect(wide).toBe(0);
});

for (const [locale, width] of [["en", 0], ["en", 820], ["ms", 0], ["pcm", 0], ["pcm", 820]] as const)
  test(`landing text is at least 16 px and no line runs past 75 characters: ${locale} ${width || "default"}`, async ({ page }) => {
    if (width) await page.setViewportSize({ width, height: 1180 });
    await page.goto(`/lang/${locale}?next=/`);
    for (const d of await page.locator("details").all()) await d.evaluate((el) => ((el as HTMLDetailsElement).open = true));
    const bad = await page.evaluate(() => {
      const out: string[] = [];
      for (const el of document.querySelectorAll(".landing main p, .landing main dd, .landing main .plain-list li, .landing main figcaption")) {
        const size = Number.parseFloat(getComputedStyle(el).fontSize);
        const perLine = new Map<number, number>();
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let t = walker.nextNode(); t; t = walker.nextNode())
          for (let i = 0; i < (t.textContent ?? "").length; i++) {
            const range = document.createRange();
            range.setStart(t, i);
            range.setEnd(t, i + 1);
            const box = range.getBoundingClientRect();
            if (box.height > 0) perLine.set(Math.round(box.bottom / 8), (perLine.get(Math.round(box.bottom / 8)) ?? 0) + 1);
          }
        const longest = Math.max(0, ...perLine.values());
        if (size < 16 || longest > 75) out.push(`${size}px ${longest} «${(el.textContent ?? "").slice(0, 30)}»`);
      }
      return out;
    });
    expect(bad).toEqual([]);
  });

test("What you get shows three large pieces of a result, with a numbered note for every tab", async ({ page }) => {
  await page.goto("/");
  const parts = page.locator(".gets__part");
  await expect(parts).toHaveCount(landing.gets.length);
  for (const [i, id] of landing.gets.entries()) {
    const part = parts.nth(i);
    const img = part.locator("img");
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    // Cut at 390 px or less of page width, so shown this wide its 14 px text is still 12 px or more.
    const shown = (await img.boundingBox())!.width;
    expect(shown).toBeGreaterThanOrEqual(Math.min(page.viewportSize()!.width * 0.85, 336));
    const marks = Object.keys(landing.crops[id as "verdict" | "checks" | "year"].marks).length;
    await expect(part.locator(".gets__tab")).toHaveCount(marks);
    await expect(part.locator(".gets__notes li")).toHaveCount(marks);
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

test("the hero sample button plays sample A inside the phone, then opens the full check", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const phone = page.locator(".stage .device--phone");
  await expect(phone.locator(".try")).toHaveCount(0);
  await page.locator('a[data-hero-try="ready"]').click();
  // The lines, the totals, then the verdict band and the first check, all inside the phone; the address stays.
  await expect(phone.locator(".try__line").first()).toBeVisible();
  await expect(phone.locator(".try__verdict")).toBeVisible({ timeout: 10_000 });
  const meant = JSON.parse(readFileSync(`data/samples/${landing.heroSample}.json`, "utf8")).verdict as keyof typeof en.verdict;
  await expect(phone.locator(".try__title")).toHaveText(en.verdict[meant]);
  await expect(phone.locator("article.card")).toHaveCount(1);
  // Styled through the try__card wrapper (landing-try.css names no check-page class, tests/css-scope.test.ts).
  await expect(phone.locator(".try__card > article")).toHaveCSS("border-radius", "12px");
  expect(new URL(page.url()).pathname).toBe("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  // "Show the picture again" puts the screenshot back; "Open the full check" opens sample A's result.
  await phone.getByRole("button", { name: en.landing.try.back }).click();
  await expect(phone.locator(".try")).toHaveCount(0);
  await page.locator('a[data-hero-try="ready"]').click();
  await phone.getByRole("link", { name: en.landing.try.open }).click({ timeout: 10_000 });
  await page.waitForURL(/\/check\?step=result$/);
  await expect(page.locator("article.card").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("the closing call's sample button still opens the full check, and reduced motion goes straight to the answer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.locator('a[data-hero-try="ready"]').click();
  await expect(page.locator(".stage .try__verdict")).toBeVisible();
  await expect(page.locator(".stage .try__line")).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const wide = await page.locator(".stage .try").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(wide).toBeLessThanOrEqual(0);
  await page.locator(".end").getByRole("link", { name: en.landing.hero.trySample }).click();
  await page.waitForURL(/\/check\?step=result$/);
});
