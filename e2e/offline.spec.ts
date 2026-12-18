import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";
import a from "../data/samples/a.json";

// Offline use (ADR 0065): after one visit with a connection, the sample's result opens again with none, and a page
// never opened on this device shows the offline page instead of the browser's error.
test.use({ serviceWorkers: "allow" });

const verdictText = en.verdict as Record<string, string>;

async function controlled(page: Page) {
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, undefined, { timeout: 20_000 });
}

async function noSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("a result opened once opens again offline, and an unopened page shows the offline page", async ({ page, context }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/check?sample=${a.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[a.verdict]!);
  await controlled(page);
  // The first load came before the worker; this one goes through it and is kept.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[a.verdict]!);

  await context.setOffline(true);
  try {
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[a.verdict]!);

    await page.goto("/how-it-works");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.offline.title);
    await expect(page.getByRole("button", { name: en.offline.retry })).toBeVisible();
    await noSideScroll(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await noSideScroll(page);
  } finally {
    await context.setOffline(false);
  }
  expect(errors).toEqual([]);
});

test("the worker is served fresh on every visit", async ({ request }) => {
  const response = await request.get("/sw.js");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
});
