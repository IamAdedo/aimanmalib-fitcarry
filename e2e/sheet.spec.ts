// One visual system for the landing page (ADR 0055): the hero sun never shows under its horizon, the sun crosses the
// sheet part by part, and the page ends on the name set as wide as the page, with no sideways scroll down to 320 px.
import { expect, test } from "@playwright/test";
import landing from "../config/landing.json";

test("the night under the hero's horizon covers the whole sun, from phone to wide screen", async ({ page }) => {
  const start = page.viewportSize()!;
  // 960 to 1150 px: the two-column hero's phone column is narrower than the sun (seen 17 Dec at 1024 px).
  const widths = start.width < 768 ? [start.width, 320] : [960, 1024, 1150, 1280, start.width];
  await page.goto("/");
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: start.height });
    const { sun, night } = await page.evaluate(() => {
      const stage = document.querySelector(".stage")!;
      const s = stage.querySelector(".stage__sun")!.getBoundingClientRect();
      const st = stage.getBoundingClientRect();
      const b = getComputedStyle(stage, "::before");
      return {
        sun: { left: s.left, right: s.right },
        night: { left: st.left + parseFloat(b.left), right: st.right - parseFloat(b.right) },
      };
    });
    expect(night.left, `${w} px`).toBeLessThanOrEqual(sun.left + 0.5);
    expect(night.right, `${w} px`).toBeGreaterThanOrEqual(sun.right - 0.5);
    // The sun stays on the page.
    expect(sun.left, `${w} px`).toBeGreaterThanOrEqual(0);
    expect(sun.right, `${w} px`).toBeLessThanOrEqual(w);
  }
});

test("each listed part opens on the sun's path, the sun further along each time, and the name closes the page", async ({ page }) => {
  const start = page.viewportSize()!;
  for (const w of start.width < 768 ? [start.width, 320] : [start.width]) {
    await page.setViewportSize({ width: w, height: start.height });
    await page.goto("/");
    const places = await page.evaluate((ids) => ids.map((id) => {
      const path = document.querySelector(`#${id} > .sunpath`);
      if (!path) return null;
      const box = path.getBoundingClientRect();
      const sun = path.querySelector(".sunpath__sun")!.getBoundingClientRect();
      return { centre: (sun.left + sun.right) / 2 - box.left, width: box.width, inside: sun.top >= box.top - 0.5 };
    }), landing.sunpath.chapters);
    let last = 0;
    for (const [i, place] of places.entries()) {
      expect(place, landing.sunpath.chapters[i]).not.toBeNull();
      const across = place!.centre / place!.width;
      expect(across).toBeGreaterThan(last);
      expect(place!.inside).toBe(true);
      last = across;
    }
    const signoff = page.locator(".footer .signoff");
    await expect(signoff).toHaveAttribute("aria-hidden", "true");
    const fit = await signoff.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(fit.scroll).toBeLessThanOrEqual(fit.client + 1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${w} px`).toBeLessThanOrEqual(0);
  }
});
