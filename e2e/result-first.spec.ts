import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";
import checkConfig from "../config/check.json";

// The result answers first (ADR 0056): the verdict and its main reason fill the first screen of an iPhone 13; what to
// change and what to ask come before the checks; the checks with nothing to fix and the year chart are folded rows that
// a keyboard opens, that print open, and that a share link shows the same way. Red on the page before ADR 0056 (no folds).
const parts = ["verdict-title", "fix-title", "questions-title", "cards-title", "fine-title", "chart-title"];

async function order(page: Page) {
  return page.evaluate((ids) => {
    const found = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => e !== null);
    const sorted = [...found].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    return { found: found.map((e) => e.id), sorted: sorted.map((e) => e.id) };
  }, parts);
}

for (const id of checkConfig.samples) {
  test(`sample ${id}: the answer comes first and the rest is folded`, async ({ page }) => {
    await page.goto(`/check?sample=${id}`);
    await expect(page).toHaveURL(/step=result$/);
    const { found, sorted } = await order(page);
    expect(sorted).toEqual(found);
    expect(found.slice(0, 3)).toEqual(["verdict-title", "fix-title", "questions-title"]);
    expect(found).toContain("chart-title");
    await expect(page.locator("details.fold__box[open]")).toHaveCount(0);
    await expect(page.locator(".chart__svg")).toBeHidden();

    const firstScreen = await page.evaluate(() => {
      const bottom = (sel: string) => document.querySelector(sel)?.getBoundingClientRect().bottom ?? null;
      return { vh: innerHeight, scrolled: scrollY, verdict: bottom(".verdict__title"), why: bottom(".verdict__why") };
    });
    expect(firstScreen.scrolled).toBe(0);
    expect(firstScreen.verdict!).toBeLessThanOrEqual(firstScreen.vh);
    if (firstScreen.why !== null) expect(firstScreen.why).toBeLessThanOrEqual(firstScreen.vh);
  });
}

test("every check card is reached and opened with the keyboard alone", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit on a phone has no Tab key; Chromium walks the same page.");
  await page.goto("/check?sample=a");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  const cards = await page.locator("article.card").evaluateAll((all) => all.map((a) => a.getAttribute("aria-labelledby")));
  expect(cards.length).toBeGreaterThan(0);
  await page.locator("#verdict-title").click();
  const reached = new Set<string>();
  const closed = page.locator("details.fold__box:not([open])");
  for (let i = 0; i < 250 && (reached.size < cards.length || (await closed.count()) > 0); i++) {
    await page.keyboard.press("Tab");
    const at = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      const fold = el?.matches("summary.fold__summary") ? (el.parentElement as HTMLDetailsElement) : null;
      return { fold: fold ? fold.open : null, card: el?.closest("article.card")?.getAttribute("aria-labelledby") ?? null };
    });
    if (at.fold === false) await page.keyboard.press("Enter");
    if (at.card) reached.add(at.card);
  }
  expect([...reached].sort()).toEqual([...cards].sort());
  await expect(page.locator(".chart__svg")).toBeVisible();
});

test("printing opens the folded rows and closes them again", async ({ page }) => {
  await page.goto("/check?sample=a");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page.locator("details.fold__box:not([open])")).toHaveCount(0);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".chart__svg")).toBeVisible();
  await expect(page.locator(".fold__icon").first()).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(page.locator("details.fold__box[open]")).toHaveCount(0);
});

test("a share link shows the result in the same order, folded the same way", async ({ page }) => {
  await page.goto("/check?sample=a");
  await expect(page).toHaveURL(/step=result$/);
  const own = await order(page);
  await page.getByRole("button", { name: en.share.make }).click();
  const field = page.getByLabel(en.share.linkLabel);
  await expect(field).toHaveValue(/\/s\/[A-Za-z0-9]{10}$/);
  await page.goto(new URL(await field.inputValue()).pathname);
  await expect(page.getByRole("note")).toBeVisible();
  expect(await order(page)).toEqual(own);
  await expect(page.locator("details.fold__box[open]")).toHaveCount(0);
});

test("at 320 px the open folds fit and their rows are easy to tap", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/check?sample=a");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  // Opened after scrolling, as a reader would reach them.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  for (const summary of await page.locator("summary.fold__summary").all()) {
    expect((await summary.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await summary.click();
  }
  await expect(page.locator("details.fold__box:not([open])")).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
