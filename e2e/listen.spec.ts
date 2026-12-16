import { expect, test, type Page } from "@playwright/test";
import made from "../data/audio/clips.json";
import site from "../config/site.json";
import en from "../messages/en.json";
import pcm from "../messages/pcm.json";
import sampleA from "../data/samples/a.json";

// Listen (config/audio.json): sample A's result read aloud. Nothing is fetched until the button is pressed; pressing it
// loads the recorded mp3 and plays it; the transcript is on the page; Pidgin plays its own clip on the sample's result.

const clip = (locale: string) => made.clips.find((c) => c.sample === "a" && c.locale === locale)!;

async function pressAndHear(page: Page, file: string, where = "") {
  const block = page.locator(`${where} .listen`.trim());
  await expect(block).toBeVisible();
  await expect(block.locator("audio")).toHaveAttribute("preload", "none");
  const response = page.waitForResponse((r) => r.url().endsWith(file));
  await block.getByRole("button", { name: en.listen.play }).click();
  const r = await response;
  expect(r.status()).toBeLessThan(400);
  // WebKit loads media out of process; Playwright sees the response but not its headers, so the type is asked separately.
  const head = await page.request.get(file);
  expect(head.headers()["content-type"]).toContain("audio/mpeg");
  await expect.poll(() => block.locator("audio").evaluate((a: HTMLAudioElement) => a.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.3);
  await expect(block).toHaveAttribute("data-playing", "yes");
  await block.getByRole("button", { name: en.listen.pause }).click();
  await expect(block).toHaveAttribute("data-playing", "no");
}

test("landing: Listen plays sample A's result in English and shows the words", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/audio/")) asked.push(r.url());
  });
  await page.goto("/");
  const a = clip("en");
  await expect(page.locator("#samples .listen__text")).toHaveText(a.text);
  expect(asked).toEqual([]);
  await pressAndHear(page, a.file, "#samples");
});

// "E fit carry?" (config/landing.json pidgin): sample A's verdict band in Pidgin and its own clip, on the English page.
test("landing: E fit carry? shows sample A's verdict in Pidgin and plays the Pidgin clip", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#pidgin");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText(en.landing.pidgin.title);
  await expect(section.locator(".pidgin__verdict")).toHaveText(pcm.verdict[sampleA.verdict as keyof typeof pcm.verdict]);
  const p = clip("pcm");
  await expect(section.locator(".listen__text")).toHaveText(p.text);
  await expect(section.locator(".listen__text")).toHaveAttribute("lang", "pcm");
  await pressAndHear(page, p.file, "#pidgin");
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

test("sample A's result in Pidgin plays the Pidgin clip", async ({ page, context, baseURL }) => {
  test.slow();
  await context.addCookies([{ name: site.localeCookie, value: "pcm", url: baseURL! }]);
  await page.goto("/check?sample=a");
  await expect(page).toHaveURL(/step=result/, { timeout: 30_000 });
  const p = clip("pcm");
  await expect(page.locator(".listen__text")).toHaveText(p.text);
  await expect(page.locator(".listen__text")).toHaveAttribute("lang", "pcm");
  await pressAndHear(page, p.file);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
