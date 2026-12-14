import { expect, test } from "@playwright/test";
import en from "../messages/en.json";
import pcm from "../messages/pcm.json";

// Pidgin (beta) carries the short strings only; everything else falls back to English (ADR 0023).
// Each test walks a whole journey (landing, language switch, sample, result, back). Its 30 s wait for the result used to equal
// the whole test budget, so a slow host ran out of time mid-wait (1 in 25 runs against the live site, 14 Dec). test.slow()
// gives the journey three times the budget, so the inner wait can actually be used.
test("Pidgin: switch language, open made-up sample A, read the verdict and questions in Pidgin, then go back to English", async ({ page }) => {
  test.slow();
  await page.goto("/");
  await page.getByRole("link", { name: pcm.footer.pcm }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "pcm");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(pcm.home.title);
  // The hero phone shows the Pidgin picture of the result.
  await expect(page.locator('img[src*="result-phone-pcm"]').first()).toBeVisible();

  await page.locator('a[data-sample="a"]').first().click();
  await expect(page).toHaveURL(/step=result/, { timeout: 30_000 });
  await expect(page.getByText(pcm.verdict.dont_pay_yet, { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: pcm.questionsBlock.title })).toBeVisible();
  // A key Pidgin does not carry shows the English string, not a raw key.
  await expect(page.getByText(en.chart.lead).first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/\{\w+\}|questions\.\w+\./);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // Follow the switch link by its address: under `next dev` the dev badge sits over the footer and swallows the click.
  const back = await page.getByRole("link", { name: en.footer.en }).getAttribute("href");
  await page.goto(back!);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText(en.verdict.dont_pay_yet, { exact: true }).first()).toBeVisible();
});

test("Pidgin result has no side scroll at 320 px", async ({ browser }) => {
  test.slow();
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await context.newPage();
  await page.goto("/lang/pcm?next=%2Fcheck%3Fsample%3Da");
  await expect(page).toHaveURL(/step=result/, { timeout: 30_000 });
  await expect(page.getByText(pcm.verdict.dont_pay_yet, { exact: true }).first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await context.close();
});
