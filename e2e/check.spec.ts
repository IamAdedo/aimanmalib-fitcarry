import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";

// Case A from the spec, typed in by hand: 5 kVA 48 V inverter, 2 × 12 V 200 Ah tubular, 2 × 550 W panels, no safety items,
// "Family house" in Lagos. The engine must answer "Don't pay yet". Labels come from the message catalog, not from copies here.

async function noSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function fillLine(page: Page, category: string, values: Record<string, string>) {
  const line = page.locator("fieldset.line").filter({ has: page.locator("legend", { hasText: category }) }).first();
  for (const [label, value] of Object.entries(values)) await line.getByLabel(label, { exact: true }).fill(value);
  return line;
}

test("hand-entered case A gives Don't pay yet", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: en.landing.hero.check }).first().click();
  await expect(page).toHaveURL(/\/check\?step=items/);
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.check.items.title);
  await noSideScroll(page);

  const i = en.check.items;
  await fillLine(page, en.category.inverter, { [i.qty]: "1", [i.kva]: "5", [i.watts]: "4000", [i.systemVolts]: "48" });
  const battery = await fillLine(page, en.category.battery, { [i.qty]: "2", [i.volts]: "12", [i.ah]: "200" });
  await battery.getByLabel(i.chemistry, { exact: true }).selectOption("tubular");
  await fillLine(page, en.category.panel, { [i.qty]: "2", [i.panelWatts]: "550" });
  await page.getByRole("button", { name: i.next }).click();

  await expect(page).toHaveURL(/step=home/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.check.home.title);
  await page.getByRole("button", { name: en.preset.family_house }).click();
  await expect(page.locator(".selected__row")).not.toHaveCount(0);
  await page.getByLabel(en.check.home.city).selectOption("lagos");
  await page.getByLabel(en.check.home.fuelWeekly).fill("40000");
  await noSideScroll(page);
  await page.getByRole("button", { name: en.check.home.next }).click();

  await expect(page).toHaveURL(/step=result/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(en.verdict.dont_pay_yet);
  // No prices were typed, so there is nothing to compare with a dated price band: seven cards, no price check.
  await expect(page.locator("article.card")).toHaveCount(7);
  await expect(page.getByRole("heading", { level: 3, name: en.card.priceCheck })).toHaveCount(0);
  await expect(page.locator("article.card--fail")).not.toHaveCount(0);
  await expect(page.getByRole("heading", { name: en.fix.title })).toBeVisible();
  await expect(page.getByRole("heading", { name: en.questionsBlock.title })).toBeVisible();
  await expect(page.getByText(en.disclaimer)).toBeVisible();
  await noSideScroll(page);

  // The phone's Back button returns to the previous step with the answers kept.
  await page.goBack();
  await expect(page).toHaveURL(/step=home/);
  await expect(page.locator(".selected__row")).not.toHaveCount(0);
});

test("asking for the result with nothing entered sends the buyer to the quote step", async ({ page }) => {
  await page.goto("/check?step=result");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.check.items.title);
  await expect(page.getByRole("status")).toHaveText(en.check.items.empty);
});
