import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";
import pcm from "../messages/pcm.json";
import ms from "../messages/ms.json";
import ha from "../messages/ha.json";
import yo from "../messages/yo.json";
import ig from "../messages/ig.json";
import site from "../config/site.json";

// The language picker sits in the header of every page (ADR 0063): a 44 px toggle that names the language, a list in the
// order of config/site.json locales, "beta" beside a partial language, and a switch that keeps the page and its query.
// Red before ADR 0063: the header had no language control (the footer list was the only one).
const names: Record<string, string> = Object.fromEntries(
  Object.entries({ en, ms, pcm, ha, yo, ig }).map(([locale, catalog]) => [locale, (catalog.footer as Record<string, string>)[locale] ?? ""]),
);
const sideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const width of [320, 390, 1440]) {
  for (const path of ["/", "/check?sample=a"]) {
    test(`${width} px ${path}: the header picker opens after scrolling, fits and lists every language`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 1000 ? 720 : 900 });
      await page.goto(path);
      if (path.includes("sample")) await expect(page).toHaveURL(/step=result/, { timeout: 30_000 });
      const toggle = page.locator("header .langpick summary");
      await expect(toggle).toBeVisible();
      expect((await toggle.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await page.evaluate(() => scrollTo(0, 400));
      await toggle.click();
      const items = page.locator("header .langpick__list li");
      await expect(items).toHaveText(site.locales.map((l) => names[l]!));
      for (const item of await page.locator("header .langpick__list a, header .langpick__list span").all()) {
        const box = (await item.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      expect(await sideScroll(page)).toBeLessThanOrEqual(0);
      await page.keyboard.press("Escape");
      await expect(items.first()).toBeHidden();
    });
  }
}

test("switching to Pidgin from a result keeps the result, and the header says beta", async ({ page }) => {
  test.slow();
  await page.goto("/check?sample=a");
  await expect(page).toHaveURL(/step=result/, { timeout: 30_000 });
  await page.locator("header .langpick summary").click();
  await page.locator("header .langpick__list").getByRole("link", { name: pcm.footer.pcm }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "pcm");
  await expect(page).toHaveURL(/\/check\?step=result$/);
  await expect(page.getByText(pcm.verdict.dont_pay_yet, { exact: true }).first()).toBeVisible();
  await expect(page.locator("header .langpick__beta")).toHaveText(pcm.footer.beta);
  await expect(page.getByText(pcm.check.result.look, { exact: true })).toBeVisible();

  await page.goto("/");
  await expect(page.getByText(pcm.landing.how.title, { exact: true }).first()).toBeVisible();
  await page.locator("header .langpick summary").click();
  await page.locator("header .langpick__list").getByRole("link", { name: en.footer.en }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("header .langpick__beta")).toHaveCount(0);
});
