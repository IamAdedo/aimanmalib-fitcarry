// The landing header (ADR 0053): one compact "Check my quote" and the page's anchors at every width, phones included, and
// a hero phone that fits whole in a laptop's first screen.
import { expect, test } from "@playwright/test";
import en from "../messages/en.json";
import landing from "../config/landing.json";

test("the header holds a compact Check my quote and every anchor, each at least 44 px, with no sideways scroll at 320 px", async ({ page }) => {
  const width = page.viewportSize()!.width;
  for (const w of width < 768 ? [width, 320] : [width]) {
    await page.setViewportSize({ width: w, height: page.viewportSize()!.height });
    await page.goto("/");
    const cta = page.locator(".masthead__cta");
    await expect(cta).toHaveText(en.landing.hero.check);
    await expect(cta).toHaveAttribute("href", "/check?step=items");
    const box = (await cta.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(w);
    // The mark and the button never overlap.
    const mark = (await page.locator(".masthead .wordmark").boundingBox())!;
    expect(mark.x + mark.width).toBeLessThanOrEqual(box.x);
    const links = page.locator(".masthead__nav a");
    await expect(links).toHaveCount(landing.nav.links.length);
    for (const [i, link] of landing.nav.links.entries()) {
      await expect(links.nth(i)).toHaveAttribute("href", `#${link.target}`);
      await expect(links.nth(i)).toHaveText(en.landing.nav[link.key as keyof typeof en.landing.nav]);
      expect((await links.nth(i).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

test("each header anchor brings its part of the page to the top, the five real quotes first", async ({ page }) => {
  await page.goto("/");
  expect(landing.nav.links[0]?.target).toBe("quotes");
  for (const link of landing.nav.links) {
    await page.evaluate(() => window.scrollTo(0, 0));
    const anchor = page.locator(`.masthead__nav a[href="#${link.target}"]`);
    await anchor.scrollIntoViewIfNeeded();
    await anchor.click();
    await expect(page).toHaveURL(new RegExp(`#${link.target}$`));
    await expect
      .poll(() => page.locator(`#${link.target}`).evaluate((el) => Math.round(el.getBoundingClientRect().top)))
      .toBeLessThanOrEqual(64);
    await expect(page.locator(`#${link.target}`)).toBeInViewport();
  }
});

test("on a laptop the hero phone stands whole in the first screen", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "desktop windows only");
  for (const [width, height] of [[1440, 900], [1280, 800], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const frame = (await page.locator(".hero .device--phone").boundingBox())!;
    expect(frame.y, `${width}x${height}`).toBeGreaterThanOrEqual(0);
    expect(frame.y + frame.height, `${width}x${height}`).toBeLessThanOrEqual(height);
    expect(frame.x + frame.width, `${width}x${height}`).toBeLessThanOrEqual(width);
  }
});
