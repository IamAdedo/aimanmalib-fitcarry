import { expect, test } from "@playwright/test";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

// The two reading pages: reached from the landing page, whole in both full languages, no side scroll at 320 px, every
// control 44 px, and the worked example opens the same sample it explains.

const pages = [
  { path: "/how-it-works", group: "method" },
  { path: "/about", group: "about" },
] as const;

test("the landing page leads to both pages", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: en.landing.how.more }).click();
  await expect(page).toHaveURL(/\/how-it-works$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.method.title);
  await page.locator(".site-links").getByRole("link", { name: en.footer.about }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.about.title);
});

for (const { path, group } of pages) {
  test(`${path} reads in Malay and English, with no unfilled placeholder`, async ({ page }) => {
    await page.goto(path);
    for (const [link, copy] of [[ms.footer.ms, ms], [en.footer.en, en]] as const) {
      await page.locator(".lang").getByRole("link", { name: link }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy[group].title);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      const text = await page.locator("body").innerText();
      expect(text).not.toMatch(/\{\w+\}|NaN|undefined/);
      expect(text).not.toMatch(/\b(method|about|landing)\.\w+\.\w+/);
    }
  });

  test(`${path} at 320 px: no side scroll, every control 44 px, with the details open`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    for (const summary of await page.locator("details > summary").all()) await summary.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll("a, button, summary")]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.height < 44 || r.width < 44);
        })
        .map((el) => el.textContent),
    );
    expect(small).toEqual([]);
  });
}

test("the worked example opens sample A's result", async ({ page }) => {
  await page.goto("/how-it-works");
  await expect(page.locator(".sums__item")).toHaveCount(3);
  await page.getByRole("link", { name: en.method.worked.open }).click();
  await page.waitForURL(/\/check\?step=result$/);
  await expect(page.locator("article.card").first()).toBeVisible();
});

test("/about lists the five public quotes, each with an answer", async ({ page }) => {
  await page.goto("/about");
  await expect(page.locator(".posts__item")).toHaveCount(5);
  await expect(page.locator(".posts__verdict")).toHaveCount(5);
});

test("city names on the sky touch no sun and stay inside the picture, at phone and desktop size", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/how-it-works");
    const bad = await page.evaluate(() => {
      const svg = document.querySelector<SVGSVGElement>(".sky__map")!;
      const { width: w, height: h } = svg.viewBox.baseVal;
      const suns = [...svg.querySelectorAll("circle")].map((c) => ({ x: c.cx.baseVal.value, y: c.cy.baseVal.value, r: c.r.baseVal.value }));
      return [...svg.querySelectorAll("text")].flatMap((t) => {
        const b = t.getBBox();
        const out = b.x < 0 || b.x + b.width > w || b.y < 0 || b.y + b.height > h;
        // The box has room above and below the letters; a quarter off each side is the ink.
        const top = b.y + b.height / 4;
        const bottom = b.y + (b.height * 3) / 4;
        const hit = suns.some((s) => Math.hypot(s.x - Math.max(b.x, Math.min(s.x, b.x + b.width)), s.y - Math.max(top, Math.min(s.y, bottom))) < s.r);
        return out || hit ? [`${t.textContent}${out ? " outside" : ""}${hit ? " on a sun" : ""}`] : [];
      });
    });
    expect(bad, `${width} px`).toEqual([]);
  }
});

test("a price never breaks across lines on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/how-it-works");
  for (const cell of await page.locator(".shops td").all()) expect(await cell.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
  })).toBe(1);
});
