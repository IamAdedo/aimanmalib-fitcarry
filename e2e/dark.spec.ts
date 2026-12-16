import { expect, test, type Page } from "@playwright/test";
import brand from "../config/brand.json";

// Dark scheme (ADR 0033): with the device set to dark, the paper sheets turn to config/brand.json "dark", every visible
// text keeps WCAG AA against the colour painted behind it, and nothing scrolls sideways at 320 px.

const pages = ["/", "/check?step=items", "/check?step=home", "/check?sample=a", "/how-it-works", "/about"];

function rgb(hexValue: string): string {
  const n = Number.parseInt(hexValue.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

async function lowContrast(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const parse = (c: string) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const p = m[1]!.split(/[ ,/]+/).filter(Boolean).map(Number);
      return { r: p[0]!, g: p[1]!, b: p[2]!, a: p.length > 3 ? p[3]! : 1 };
    };
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    // The painted ground: the nearest opaque background, with translucent ones above it blended in. Text over an image
    // is skipped (the image, not a colour, is its ground).
    const ground = (el: Element) => {
      const layers: { r: number; g: number; b: number; a: number }[] = [];
      for (let e: Element | null = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage !== "none" && !s.backgroundImage.includes("gradient")) return null;
        const c = parse(s.backgroundColor);
        if (c && c.a > 0) {
          layers.push(c);
          if (c.a >= 1) break;
        }
      }
      let out = { r: 0, g: 0, b: 0 };
      layers.reverse().forEach((c, i) => {
        out = i === 0 ? c : { r: c.r * c.a + out.r * (1 - c.a), g: c.g * c.a + out.g * (1 - c.a), b: c.b * c.a + out.b * (1 - c.a) };
      });
      return out;
    };
    const bad: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const el = t.parentElement;
      if (!el || !t.textContent?.trim() || el.closest(".sr-only,[aria-hidden=true],svg")) continue;
      const s = getComputedStyle(el);
      if (el.getBoundingClientRect().width === 0 || s.visibility === "hidden" || s.opacity === "0") continue;
      const fg = parse(s.color);
      const bg = ground(el);
      if (!fg || !bg) continue;
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x) as [number, number];
      const ratio = (hi + 0.05) / (lo + 0.05);
      const size = Number.parseFloat(s.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
      if (ratio < (large ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)} «${t.textContent.trim().slice(0, 40)}»`);
    }
    return bad;
  });
}

for (const path of pages) {
  test(`dark scheme: ${path} turns the sheet dark and keeps every text at AA`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(path);
    if (path.includes("sample")) await expect(page.locator(".verdict")).toBeVisible({ timeout: 20_000 });
    // Same budget as the sample wait: on a loaded host the form hydrates after the default 5 s (live site, 14 Dec).
    else if (path.startsWith("/check")) await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes", { timeout: 20_000 });
    const sheet = page.locator(path === "/" ? ".paper" : ".sheet__paper");
    await expect(sheet).toHaveCSS("background-color", rgb(brand.dark.paper));
    for (const d of await page.locator("details").all()) await d.evaluate((e) => ((e as HTMLDetailsElement).open = true));
    expect(await lowContrast(page)).toEqual([]);
  });
}

test("dark scheme at 320 px: no page scrolls sideways", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ colorScheme: "dark" });
  for (const path of pages) {
    await page.goto(path);
    if (path.includes("sample")) await expect(page.locator(".verdict")).toBeVisible({ timeout: 20_000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("light scheme keeps the paper sheet", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/check?step=items");
  await expect(page.locator(".sheet__paper")).toHaveCSS("background-color", rgb(brand.color.paper));
});

test("device frames on the landing page show the screenshot taken in the visitor's scheme", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    for (const img of await page.locator(".device__screen").all()) {
      await img.scrollIntoViewIfNeeded();
      // The PNG or one of its WebP copies (<name>-<width>.webp, ADR 0045), from the visitor's scheme.
      const dark = /-dark(?:-\d+\.webp|\.png)$/;
      const light = /\/(?:result|step)-[a-z]+-[a-z]+(?:-\d+\.webp|\.png)$/;
      await expect.poll(() => img.evaluate((e) => (e as HTMLImageElement).currentSrc)).toMatch(scheme === "dark" ? dark : light);
      expect(await img.evaluate((e) => (e as HTMLImageElement).currentSrc)).toMatch(scheme === "dark" ? dark : light);
    }
  }
});
