import { expect, test } from "@playwright/test";
import en from "../messages/en.json";
import landing from "../config/landing.json";

// ADR 0061: a shorter home page. Data, Questions and Honest limits start folded behind their headings; on a phone How it
// works, What you get, Why it matters and the Pidgin part slide sideways; the five real quotes stay open.
const folds = [
  { id: "data", title: en.landing.data.title },
  { id: "faq", title: en.landing.faq.title },
  { id: "limits", title: en.landing.limits.title },
];

test("the phone home page stays within its height with every fold shut", async ({ page }, info) => {
  test.skip(info.project.name !== "webkit-iphone13", "the budget is for a phone");
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  info.annotations.push({ type: "height", description: String(height) });
  expect(height).toBeLessThanOrEqual(landing.phoneHeight.max);
});

test("the three reference parts start folded with their headings in view, the real quotes stay open", async ({ page }) => {
  await page.goto("/");
  for (const fold of folds) {
    const part = page.locator(`#${fold.id}`);
    await expect(part.getByRole("heading", { level: 2, name: fold.title })).toBeVisible();
    await expect(part.locator("details.part-fold")).not.toHaveAttribute("open", /.*/);
  }
  const quotes = page.locator("#quotes");
  await expect(quotes.locator("details.part-fold")).toHaveCount(0);
  for (const card of await quotes.locator(".realq__list > li").all()) await expect(card).toBeVisible();
});

test("a fold opens from its heading by keyboard", async ({ page }) => {
  await page.goto("/");
  const summary = page.locator("#limits summary.part-fold__summary");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#limits details.part-fold")).toHaveAttribute("open", "");
  await expect(page.locator("#limits .plain-list li").first()).toBeVisible();
});

test("the header's Questions anchor and a #link both open the folded part they point at", async ({ page }) => {
  await page.goto("/");
  await page.locator(".masthead").getByRole("link", { name: en.landing.nav.faq }).click();
  await expect(page.locator("#faq details.part-fold")).toHaveAttribute("open", "");
  await expect(page.locator("#faq .faq__item").first()).toBeInViewport();
  await page.goto("/#data");
  await expect(page.locator("#data details.part-fold")).toHaveAttribute("open", "");
});

test("on a phone the long parts slide sideways inside the page, and 320 px has no sideways scroll", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "webkit-iphone13", "rails are for a phone");
  await page.goto("/");
  for (const rail of ["#how .rail", "#what .rail", "#why .rail", "#pidgin .rail"]) {
    const sizes = await page.locator(rail).evaluate((el) => [el.scrollWidth, el.clientWidth]);
    expect(sizes[0], rail).toBeGreaterThan(sizes[1]!);
  }
  const narrow = await browser.newPage({ viewport: { width: 320, height: 700 } });
  await narrow.goto("/");
  expect(await narrow.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await narrow.close();
});

test("the icons and the manifest answer", async ({ request }) => {
  for (const path of ["/favicon.ico", "/apple-touch-icon.png", "/apple-icon.png", "/manifest.webmanifest", "/icons/icon-512.png"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.short_name).toBe(en.brand.name);
});
