import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";
import checkConfig from "../config/check.json";
import a from "../data/samples/a.json";
import b from "../data/samples/b.json";
import c from "../data/samples/c.json";

// "Try a made-up quote": one tap from the landing page or from step 1 opens the result, with no API call. The verdict
// each sample should show is read from its own file, so the test follows the data, not copies of it.
const samples = [a, b, c].filter((s) => checkConfig.samples.includes(s.id));
const verdictText = en.verdict as Record<string, string>;

async function noSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const sample of samples) {
  test(`sample ${sample.id} from the landing page opens on its result in one tap`, async ({ page }) => {
    const calls: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname.startsWith("/api/") && !r.url().endsWith("/api/health")) calls.push(r.url());
    });
    await page.goto("/");
    await noSideScroll(page);
    await page.locator(`a[data-sample="${sample.id}"]`).click();
    await expect(page).toHaveURL(/\/check\?step=result$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[sample.verdict]!);
    await expect(page.getByRole("note")).toContainText(en.samples.notice);
    await expect(page.locator("article.card")).not.toHaveCount(0);
    await noSideScroll(page);
    expect(calls).toEqual([]);
  });
}

test("a sample from step 1 can be edited, and the edit makes it the buyer's own", async ({ page }) => {
  const sample = samples.find((s) => s.items.some((i) => i.category === "inverter"))!;
  await page.goto("/check?step=items");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  await page.locator(`a[data-sample="${sample.id}"]`).click();
  await expect(page).toHaveURL(/step=result$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[sample.verdict]!);

  await page.getByRole("button", { name: en.check.result.edit }).click();
  await expect(page).toHaveURL(/step=items/);
  const inverter = page.locator("fieldset.line").filter({ has: page.locator("legend", { hasText: en.category.inverter }) }).first();
  const kva = sample.items.find((i) => i.category === "inverter")!.kva!;
  await expect(inverter.getByLabel(en.check.items.kva, { exact: true })).toHaveValue(String(kva));
  await inverter.getByLabel(en.check.items.warrantyYears, { exact: true }).fill("3");

  await page.getByRole("button", { name: en.check.items.next }).click();
  await page.getByRole("button", { name: en.check.home.next }).click();
  await expect(page).toHaveURL(/step=result$/);
  await expect(page.locator("article.card")).not.toHaveCount(0);
  await expect(page.getByRole("note")).toHaveCount(0);
});

test("'Enter my own quote' clears the sample and returns to an empty step 1", async ({ page }) => {
  await page.goto(`/check?sample=${samples[0]!.id}`);
  await expect(page).toHaveURL(/step=result$/);
  await page.getByRole("button", { name: en.samples.startOwn }).click();
  await expect(page).toHaveURL(/step=items/);
  const inverter = page.locator("fieldset.line").filter({ has: page.locator("legend", { hasText: en.category.inverter }) }).first();
  await expect(inverter.getByLabel(en.check.items.qty, { exact: true })).toHaveValue("");
});

test("an unknown sample id lands on an empty step 1", async ({ page }) => {
  await page.goto("/check?sample=nope");
  await expect(page).toHaveURL(/step=items/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.check.items.title);
});

test("the sample list fits a 320 px phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/check?step=items"]) {
    await page.goto(path);
    await expect(page.locator("a[data-sample]")).toHaveCount(samples.length);
    await noSideScroll(page);
  }
});

// Regression: on a busy server the sample opened on step 1 and stayed there (WebKit, 6 of 16 runs on the live site), because
// moving to the result waited on a server round trip (router.replace). Steps are client state now; holding every
// server-component request back proves the sample and the step buttons no longer wait on one.
test("a sample and the step buttons answer while the server is slow", async ({ page }) => {
  await page.route("**/check?**", async (route) => {
    if (route.request().headers()["rsc"]) await new Promise((r) => setTimeout(r, 15_000));
    await route.continue().catch(() => {});
  });
  const sample = samples[0]!;
  await page.goto(`/check?sample=${sample.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[sample.verdict]!);
  await expect(page).toHaveURL(/\?step=result$/);
  await page.getByRole("button", { name: en.check.result.edit }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.check.items.title);
  await expect(page).toHaveURL(/\?step=items$/);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[sample.verdict]!);

  // The sample links on step 1 open their result in place too.
  const other = samples[samples.length - 1]!;
  await page.goto("/check?step=items");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  await page.locator(`a[data-sample="${other.id}"]`).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[other.verdict]!);
  await expect(page).toHaveURL(/\?step=result$/);
});

test("a sample from step 1 opened with ctrl or cmd leaves this page where it was", async ({ page, context }) => {
  const sample = samples[0]!;
  await page.goto("/check?step=items");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  const opened = context.waitForEvent("page", { timeout: 5_000 }).catch(() => null);
  await page.locator(`a[data-sample="${sample.id}"]`).click({ modifiers: ["ControlOrMeta"] });
  await opened.then((p) => p?.close());
  await expect(page).toHaveURL(/\/check\?step=items$/);
  await expect(page.locator(`a[data-sample="${sample.id}"]`)).toBeVisible();
});

// Lighthouse heading-order (ADR 0045): going down, a heading is at most one level below the one before it.
for (const path of ["/", `/check?sample=${samples[0]!.id}`]) {
  test(`headings on ${path} never skip a level`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (path !== "/") await expect(page.locator("article.card")).not.toHaveCount(0);
    const levels = await page.locator("h1, h2, h3, h4, h5, h6").evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
    const skips = levels.flatMap((level, i) => (i > 0 && level > levels[i - 1]! + 1 ? [`h${levels[i - 1]} → h${level}`] : []));
    expect(skips).toEqual([]);
  });
}

// Regression for the sample result's LCP (ADR 0046): the result used to be worked out only after the page's script ran,
// so the server sent an empty step and the largest paint waited about a second for it. The server now sends the result
// itself: with the app's script bundles blocked (only the page's own inline scripts run, which place the streamed part)
// the verdict and the check cards are already there, and with them the browser takes the page over without a hydration error.
for (const sample of samples) {
  test(`sample ${sample.id}'s result arrives in the server's HTML and hydrates cleanly`, async ({ browser, page }) => {
    const plain = await browser.newContext();
    const still = await plain.newPage();
    await still.route("**/_next/static/**/*.js", (route) => route.abort());
    await still.goto(`/check?sample=${sample.id}`);
    await expect(still.getByRole("heading", { level: 1 })).toContainText(verdictText[sample.verdict]!);
    await expect(still.locator("article.card")).not.toHaveCount(0);
    await plain.close();

    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && /hydrat/i.test(m.text())) problems.push(m.text());
    });
    await page.goto(`/check?sample=${sample.id}`);
    await expect(page).toHaveURL(/\?step=result$/);
    await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(verdictText[sample.verdict]!);
    expect(problems).toEqual([]);
  });
}

test("the year chart's month letters stay readable on phones", async ({ page }) => {
  await page.goto("/");
  await page.locator('a[data-sample="a"]').first().click();
  // The year chart is a folded row (ADR 0056): open it first.
  await page.locator("section[aria-labelledby=chart-title] .fold__summary").click();
  await page.locator(".chart__svg").waitFor();
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    // The drawing is scaled to the column, so the size on screen is the font size times that scale.
    const px = await page.locator(".chart__month").first().evaluate((el) => {
      const svg = (el as SVGTextElement).ownerSVGElement!;
      return Number.parseFloat(getComputedStyle(el).fontSize) * (svg.getBoundingClientRect().width / svg.viewBox.baseVal.width);
    });
    expect(px, `${width} px wide`).toBeGreaterThanOrEqual(11.9);
  }
});
