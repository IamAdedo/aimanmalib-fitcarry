// The landing header (ADR 0053): one compact "Check my quote" and the page's anchors at every width, phones included, and
// a hero phone that fits whole in a laptop's first screen.
import { expect, test } from "@playwright/test";
import en from "../messages/en.json";
import landing from "../config/landing.json";
import site from "../config/site.json";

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

test("at tablet and small laptop widths the first anchor starts clear of the mark and no anchor is cut, in every language", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "tablet and wider windows only");
  test.setTimeout(180_000);
  for (const locale of site.locales) {
    await page.goto(`/lang/${locale}?next=/`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    for (const w of [768, 820, 834, 959, 960, 1024]) {
      const where = `${locale} ${w}`;
      await page.setViewportSize({ width: w, height: 1000 });
      const nav = (await page.locator(".masthead__nav").boundingBox())!;
      const mark = (await page.locator(".masthead .wordmark").boundingBox())!;
      const first = (await page.locator(".masthead__nav a").first().boundingBox())!;
      const last = (await page.locator(".masthead__nav a").last().boundingBox())!;
      expect(first.x, where).toBeGreaterThanOrEqual(nav.x);
      expect(last.x + last.width, where).toBeLessThanOrEqual(nav.x + nav.width + 0.5);
      // Beside the mark on one line, or on the row below it.
      const below = first.y >= mark.y + mark.height;
      expect(below || first.x >= mark.x + mark.width, where).toBe(true);
      const cta = (await page.locator(".masthead__cta").boundingBox())!;
      expect(cta.x + cta.width, where).toBeLessThanOrEqual(w);
      // What a finger at the anchor's middle touches is the anchor itself.
      const hit = await page.locator(".masthead__nav a").first().evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      expect(hit, where).toBe(true);
    }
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

test("on a laptop the title sits close under the header and the phone fills the right-hand column", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "desktop windows only");
  test.slow(); // four page loads: two widths in two colour schemes
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [width, height] of [[1440, 900], [1280, 800]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const at = `${width}x${height} ${scheme}`;
      const head = (await page.locator(".masthead").boundingBox())!;
      const title = (await page.locator(".hero__title").boundingBox())!;
      const stage = (await page.locator(".hero .stage").boundingBox())!;
      const phone = (await page.locator(".hero .device--phone").boundingBox())!;
      expect(title.y - (head.y + head.height), at).toBeLessThanOrEqual(landing.desktopHero.titleGap);
      expect(stage.x, at).toBeGreaterThanOrEqual(width / 2);
      expect(phone.width / stage.width, at).toBeGreaterThanOrEqual(landing.desktopHero.phoneShare);
      await expect(page.locator(".hero .device--phone img"), at).toBeVisible();
    }
  }
});

test("on phones the anchor row fades the edge that hides more anchors, and fades nothing once all fit", async ({ page }) => {
  const width = page.viewportSize()!.width;
  const nav = page.locator(".masthead__nav");
  const mask = () => nav.evaluate((el) => {
    const s = getComputedStyle(el);
    return s.maskImage || s.webkitMaskImage || "none";
  });
  if (width >= 960) {
    await page.goto("/");
    await expect(nav).toHaveAttribute("data-cue", "none");
    expect(await mask()).toBe("none");
    return;
  }
  for (const w of [width, 320]) {
    await page.setViewportSize({ width: w, height: page.viewportSize()!.height });
    await page.goto("/");
    // The last anchor starts out past the row's right edge: the cue is real, not decoration.
    const row = (await nav.boundingBox())!;
    const last = (await nav.locator("a").last().boundingBox())!;
    expect(last.x + last.width, `${w}`).toBeGreaterThan(row.x + row.width);
    await expect(nav).toHaveAttribute("data-cue", "after");
    expect(await mask(), `${w}`).toContain("gradient");
    await nav.evaluate((el) => el.scrollTo({ left: 60 }));
    await expect(nav).toHaveAttribute("data-cue", "both");
    await nav.evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
    await expect(nav).toHaveAttribute("data-cue", "before");
    expect(await mask(), `${w}`).toContain("gradient");
    // The last anchor is whole and still the thing a finger touches.
    const end = (await nav.locator("a").last().boundingBox())!;
    expect(end.x + end.width, `${w}`).toBeLessThanOrEqual(w + 0.5);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${w}`).toBeLessThanOrEqual(0);
  }
});
