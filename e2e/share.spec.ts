import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";
import checkConfig from "../config/check.json";
import a from "../data/samples/a.json";

// "Share with family" (PRD 5.6): the result makes a read-only link; the link opens the same verdict for anyone, with a
// link-preview card under 300 KB, and an unknown link says so instead of erroring.
const verdictText = en.verdict as Record<string, string>;
const sample = a;
const MAX_CARD_BYTES = 300 * 1024;

async function noSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("a result makes a share link that opens the same verdict, read only", async ({ page, request }) => {
  test.skip(!checkConfig.samples.includes(sample.id), "sample A is not offered");
  await page.goto(`/check?sample=${sample.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[sample.verdict]!);
  // The server sends the result (ADR 0046); its buttons answer once the page has taken over, which rewrites the address.
  await expect(page).toHaveURL(/step=result$/);

  await page.getByRole("button", { name: en.share.make }).click();
  const field = page.getByLabel(en.share.linkLabel);
  await expect(field).toHaveValue(/\/s\/[A-Za-z0-9]{10}$/);
  const url = await field.inputValue();
  const whatsapp = page.getByRole("link", { name: en.share.whatsapp });
  await expect(whatsapp).toHaveAttribute("href", new RegExp(`^https://wa\\.me/\\?text=.*${encodeURIComponent(url).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  for (const control of [field, whatsapp, page.getByRole("button", { name: en.share.copy })]) {
    const box = (await control.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  await noSideScroll(page);

  const path = new URL(url).pathname;
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[sample.verdict]!);
  await expect(page.getByRole("note")).toContainText("Shared check, read only.");
  await expect(page.locator("article.card")).not.toHaveCount(0);
  await expect(page.getByRole("button", { name: en.share.make })).toHaveCount(0);
  await expect(page.getByRole("link", { name: en.shared.cta })).toHaveAttribute("href", "/check?step=items");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await noSideScroll(page);

  const card = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(card).toContain(`${path}/opengraph-image`);
  const res = await request.get(new URL(card!).pathname);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
  expect((await res.body()).byteLength).toBeLessThanOrEqual(MAX_CARD_BYTES);
});

test("an unknown or expired link says it no longer opens and offers a check", async ({ page }) => {
  const res = await page.goto("/s/abcdefghij");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.shared.missingTitle);
  await expect(page.getByRole("link", { name: en.shared.cta })).toBeVisible();
  await noSideScroll(page);
});
