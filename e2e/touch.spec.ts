import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";

// Every control a buyer can press on the landing page, each step of /check and the result must be at least 44 × 44 px
// (Apple's minimum touch target). Measured with getBoundingClientRect, so a CSS change that shrinks a control fails here.
const MIN = 44;

async function smallControls(page: Page): Promise<string[]> {
  return page.evaluate((min) => {
    const out: string[] = [];
    const sel = "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]";
    for (const el of document.querySelectorAll(sel)) {
      // A checkbox, radio or file input is pressed through its label; the label is the target.
      const target = el.matches("input[type=checkbox], input[type=radio], input[type=file]") ? el.closest("label") : el;
      if (!target) continue;
      const style = getComputedStyle(target);
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (target.closest(".sr-only, [hidden], details:not([open]) > :not(summary)")) continue;
      const r = target.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (r.width < min || r.height < min) {
        const name = (target.getAttribute("aria-label") ?? target.textContent ?? "").trim().slice(0, 40);
        out.push(`${target.tagName.toLowerCase()} "${name}" ${r.width.toFixed(1)} × ${r.height.toFixed(1)}`);
      }
    }
    return out;
  }, MIN);
}

async function noSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("every control on the landing page and each check step is at least 44 × 44 px", async ({ page }) => {
  await page.goto("/");
  expect(await smallControls(page)).toEqual([]);

  await page.goto("/check?step=items");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  expect(await smallControls(page)).toEqual([]);

  await page.goto("/check?step=home");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.check.home.title);
  // The server sends the step already drawn; a tap before React is ready is lost, so wait for it.
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  await page.getByRole("button", { name: en.preset.family_house }).click();
  await expect(page.locator(".selected__row")).not.toHaveCount(0);
  expect(await smallControls(page)).toEqual([]);

  await page.goto("/check?sample=a");
  await expect(page).toHaveURL(/step=result/);
  await expect(page.locator("article.card").first()).toBeVisible();
  // Open every "How we checked" and "Show the numbers" so the controls inside count too.
  for (const summary of await page.locator("details > summary").all()) await summary.click();
  expect(await smallControls(page)).toEqual([]);
});

test("on a phone the step button stays on screen and focused fields scroll clear of it", async ({ page }, info) => {
  test.skip(info.project.name !== "webkit-iphone13", "The bar only sticks on phone widths.");
  await page.goto("/check?step=items");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  const next = page.getByRole("button", { name: en.check.items.next });
  // At the top of a long form the button is already on screen, without scrolling.
  await expect(next).toBeInViewport();
  const viewport = page.viewportSize()!;
  const box = (await next.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);

  // A field focused near the bottom of the screen ends above the bar, not under it.
  const bar = page.locator(".step__actions--stick");
  const field = page.getByLabel(en.check.items.quoteTotal, { exact: true });
  for (const input of await page.locator(".manual input").all()) {
    await input.focus();
    await page.waitForTimeout(300);
    const [f, b] = [(await input.boundingBox())!, (await bar.boundingBox())!];
    expect(f.y + f.height, "a focused field is hidden under the bar").toBeLessThanOrEqual(b.y + 0.5);
  }
  await field.focus();
  await page.waitForTimeout(300);
  const [f, b] = [(await field.boundingBox())!, (await bar.boundingBox())!];
  expect(f.y + f.height).toBeLessThanOrEqual(b.y + 0.5);

  await next.click();
  await expect(page).toHaveURL(/step=home/);
  await expect(page.getByRole("button", { name: en.check.home.next })).toBeInViewport();

  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/check?step=items");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  await expect(page.getByRole("button", { name: en.check.items.next })).toBeInViewport();
  await noSideScroll(page);
});
