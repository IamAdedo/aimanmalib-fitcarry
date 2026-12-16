import { expect, test } from "@playwright/test";
import en from "../messages/en.json";
import ha from "../messages/ha.json";
import yo from "../messages/yo.json";
import ig from "../messages/ig.json";
import pcm from "../messages/pcm.json";
import ms from "../messages/ms.json";
import site from "../config/site.json";

// Hausa, Yoruba and Igbo (beta, ADR 0035) carry the verdict banner, the installer questions and the main buttons only;
// everything else is English. The landing pictures are the English ones (config/landing.json shots.locales).
const catalogs = { ha, yo, ig } as const;

for (const [locale, catalog] of Object.entries(catalogs)) {
  test(`${locale}: switch from the footer, open made-up sample A, read the verdict and the installer questions`, async ({ page }) => {
    test.slow();
    await page.goto("/");
    const name = (catalog.footer as Record<string, string>)[locale];
    const href = await page.getByRole("link", { name }).getAttribute("href");
    await page.goto(href!);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(catalog.home.title);
    await expect(page.locator('img[src*="result-phone-en"]').first()).toBeVisible();

    await page.goto("/check?sample=a");
    await expect(page).toHaveURL(/step=result/, { timeout: 30_000 });
    await expect(page.getByText(catalog.verdict.dont_pay_yet, { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: catalog.questionsBlock.title })).toBeVisible();
    await expect(page.getByText(en.how.title).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/\{\w+\}|questions\.\w+\./);
  });
}

test("the footer lists the languages in the order of config/site.json", async ({ page }) => {
  const names = Object.fromEntries(
    Object.entries({ en, ms, pcm, ha, yo, ig }).map(([locale, catalog]) => [locale, (catalog.footer as Record<string, string>)[locale]]),
  );
  await page.goto("/");
  await expect(page.locator(".lang li")).toHaveText(site.locales.map((locale) => names[locale] ?? ""));
});

test("Hausa result and the six-language switch have no side scroll at 320 px", async ({ browser }) => {
  test.slow();
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await context.newPage();
  await page.goto("/lang/ha?next=%2Fcheck%3Fsample%3Da");
  await expect(page).toHaveURL(/step=result/, { timeout: 30_000 });
  await expect(page.getByText(ha.verdict.dont_pay_yet, { exact: true }).first()).toBeVisible();
  await page.locator(".lang").scrollIntoViewIfNeeded();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  for (const link of await page.locator(".lang a, .lang span").all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await context.close();
});
