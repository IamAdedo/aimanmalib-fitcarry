import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";
import checkConfig from "../config/check.json";
import a from "../data/samples/a.json";
import b from "../data/samples/b.json";
import c from "../data/samples/c.json";
import realPair from "../data/real-pairs/thrillhouse-5kw.json";
import smallerQuote from "../data/real-quotes/installer-page-5kw-lifepo4.json";

// Compare quotes (ADR 0043): two or three quotes for one home. Expected words come from the catalog and the sample files.
const all = [a, b, c];
const pair = checkConfig.compare.samples.map((id) => all.find((s) => s.id === id)!);
const name = (n: number) => en.compare.open.replace("{n}", String(n));
const verdicts = en.verdict as Record<string, string>;

async function noSideScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}
const ready = (page: Page) => expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");

test("two made-up quotes open side by side from the landing page, with no API call", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api/")) calls.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("link", { name: en.compare.samplesLink }).click();
  await expect(page).toHaveURL(/\/check\?step=compare$/);
  await expect(page.locator(".vs-quote")).toHaveCount(pair.length);
  // The first quote is at its own home, so it keeps its own answer.
  await expect(page.locator(".vs-quote").first()).toContainText(verdicts[pair[0]!.verdict]!);
  await noSideScroll(page);

  // A reload keeps the comparison; one quote in full leads back to it.
  await page.reload();
  await expect(page.locator(".vs-quote")).toHaveCount(pair.length);
  await page.getByRole("button", { name: name(2) }).click();
  await expect(page).toHaveURL(/step=result$/);
  await expect(page.locator(".vs-strip")).toContainText("2");
  await expect(page.locator(".listen")).toHaveCount(0);
  await page.getByRole("button", { name: en.compare.back }).first().click();
  await expect(page.locator(".vs-quote")).toHaveCount(pair.length);
  expect(calls).toEqual([]);
});

test("a second quote is typed in, compared for the same home, edited and dropped", async ({ page }) => {
  await page.goto(`/check?sample=${a.id}`);
  await expect(page).toHaveURL(/step=result$/);
  await page.getByRole("button", { name: en.compare.block.add }).click();
  await expect(page).toHaveURL(/step=items$/);
  await expect(page.locator(".vs-strip")).toBeVisible();
  // A sample would bring its own home, so none is offered here.
  await expect(page.locator("a[data-sample]")).toHaveCount(0);

  const line = (label: string) => page.locator("fieldset.line").filter({ has: page.locator("legend", { hasText: label }) }).first();
  const fill = async (part: string, values: [string, string][]) => {
    for (const [label, v] of values) await line(part).getByLabel(label, { exact: true }).fill(v);
  };
  const f = en.check.items;
  await fill(en.category.inverter, [[f.qty, "1"], [f.watts, "5000"], [f.systemVolts, "48"]]);
  await fill(en.category.battery, [[f.qty, "2"], [f.volts, "51.2"], [f.ah, "100"]]);
  await line(en.category.battery).getByLabel(f.chemistry).selectOption("lifepo4");
  await fill(en.category.panel, [[f.qty, "8"], [f.panelWatts, "550"]]);
  await page.getByLabel(f.quoteTotal, { exact: true }).fill("4000000");
  await page.getByRole("button", { name: en.compare.next }).click();

  await expect(page).toHaveURL(/step=compare$/);
  await expect(page.locator(".vs-quote")).toHaveCount(2);
  await expect(page.locator('[data-quote="2"]')).toContainText("4,000,000");

  // A change of home reaches both quotes.
  await page.getByRole("button", { name: en.check.result.editHome }).click();
  await page.getByRole("button", { name: en.compare.next }).click();
  await expect(page.locator(".vs-quote")).toHaveCount(2);

  await page.getByRole("button", { name: en.compare.dropNamed.replace("{n}", "1") }).click();
  await expect(page).toHaveURL(/step=result$/);
  await expect(page.locator(".vs-strip")).toHaveCount(0);
  await expect(page.getByRole("button", { name: en.compare.block.add })).toBeVisible();
});

test("a quote added by mistake can be dropped before anything is typed", async ({ page }) => {
  await page.goto(`/check?sample=${a.id}`);
  // The server sends the result (ADR 0046); its buttons answer once the page has taken over, which rewrites the address.
  await expect(page).toHaveURL(/step=result$/);
  await page.getByRole("button", { name: en.compare.block.add }).click();
  await page.getByRole("button", { name: en.compare.drop }).click();
  await expect(page).toHaveURL(/step=result$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdicts[a.verdict]!);
});

test("an address with fewer than two known quotes opens on step 1, and a lone quote answers with its own result", async ({ page }) => {
  await page.goto(`/check?compare=${a.id},nope`);
  await expect(page).toHaveURL(/step=items$/);
  await ready(page);
  await page.goto(`/check?sample=${a.id}`);
  await expect(page).toHaveURL(/step=result$/);
  await page.goto("/check?step=compare");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(verdicts[a.verdict]!);
});

test("three quotes fit a 320 px phone and every control is at least 44 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`/check?compare=${all.map((s) => s.id).join(",")}`);
  await expect(page.locator(".vs-quote")).toHaveCount(Math.min(3, checkConfig.compare.max));
  await noSideScroll(page);
  const small = await page.locator(".flow :is(button, a[href])").evaluateAll((els) =>
    els.map((e) => e.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length,
  );
  expect(small).toBe(0);
});

// The real pair (ADR 0059): two packages from one installer's pages, checked for the same home. The answers are the ones
// tests/real-pairs.test.ts gets from the engine for this frozen file; here they must reach the page, each card linking to its page.
test("two real packages from one installer open from the landing page, each with its answer and its source page", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  const open = page.getByRole("link", { name: en.compare.realLink });
  // The flow swaps ?compare= for ?step=compare once it has loaded the pair, so the link, not the address bar, names the pair.
  await expect(open).toHaveAttribute("href", new RegExp(`compare=${realPair.id}$`));
  await open.click();
  await expect(page).toHaveURL(/\/check\?/);
  const cards = page.locator(".vs-quote");
  await expect(cards).toHaveCount(realPair.quotes.length);
  await expect(cards.nth(0)).toContainText(verdicts.dont_pay_yet!);
  await expect(cards.nth(1)).toContainText(verdicts.check_before_you_pay!);
  const sources = [smallerQuote.source.url, realPair.quotes[1]!.source!.url];
  for (const [i, url] of sources.entries()) {
    await expect(cards.nth(i).locator(".vs-quote__from a")).toHaveAttribute("href", url);
  }
  await noSideScroll(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await noSideScroll(page);
  expect(errors).toEqual([]);
});
