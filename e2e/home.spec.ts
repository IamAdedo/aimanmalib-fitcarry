import { expect, test } from "@playwright/test";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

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

test("search indexing is closed but previews are allowed", async ({ request }) => {
  const home = await request.get("/");
  expect(home.headers()["x-robots-tag"]).toContain("noindex");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).not.toMatch(/Disallow:\s*\/\s*$/m);
});
