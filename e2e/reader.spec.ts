import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";
import fixture from "../tests/fixtures/reading-a.json";

// "Read my quote" with the AI answered by a frozen fixture (a made-up quote like sample A): the read lines fill the form,
// the unsure line must be confirmed before the engine runs, and a failure offers the hand-entry form. No model is called.
// Against a server where the reader is off (no key), these tests are skipped: the form there is hand entry only.

const r = en.check.reader;

async function openItems(page: Page) {
  await page.goto("/check?step=items");
  await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
  test.skip((await page.locator('[data-reader="photo"]').count()) === 0, "quote reader is off on this server");
}

async function noSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("an uploaded quote is read into lines, the unsure line is confirmed, then the engine answers", async ({ page }) => {
  await openItems(page);
  const sent: string[] = [];
  await page.route("**/api/extract", async (route) => {
    sent.push(route.request().postDataBuffer()?.toString("latin1") ?? "");
    await route.fulfill({ json: { ok: true, reading: fixture, cached: false, servedBy: "fixture" } });
  });

  await page.locator('input[data-reader="file"]').setInputFiles({ name: "quote.png", mimeType: "image/png", buffer: Buffer.from("not a real photo") });
  await expect(page.getByRole("status").filter({ hasText: r.done.replace("{count}", "4") })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]!).toContain('filename="quote.png"');
  await expect(page.getByText(fixture.unreadable[0]!)).toBeVisible();
  // The total the reader found shows in the field the buyer checks (it was in the form but the box stayed empty).
  await expect(page.getByLabel(en.check.items.quoteTotal)).toHaveValue(String(fixture.quote_total));
  await expect(page.locator(".line--check")).toHaveCount(1);
  await expect(page.locator(".line--check")).toContainText(fixture.items[2]!.source_text);
  await noSideScroll(page);

  // The engine does not run while a line still says "Check this".
  await page.getByRole("button", { name: en.check.items.next }).click();
  await expect(page.locator(".step [role=alert]")).toHaveText(r.needConfirm);
  await expect(page).toHaveURL(/step=items/);
  await expect(page.getByRole("button", { name: r.confirm })).toBeFocused();

  await page.getByRole("button", { name: r.confirm }).click();
  await expect(page.locator(".line--check")).toHaveCount(0);
  await expect(page.locator(".step [role=alert]")).toHaveCount(0);
  await page.getByRole("button", { name: en.check.items.next }).click();

  await expect(page).toHaveURL(/step=home/);
  await page.getByRole("button", { name: en.preset.family_house }).click();
  await page.getByLabel(en.check.home.city).selectOption("lagos");
  await page.getByRole("button", { name: en.check.home.next }).click();
  await expect(page).toHaveURL(/step=result/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(en.verdict.dont_pay_yet);
});

test("when the reader is off, pasted text gets a plain message and a way to enter the items by hand", async ({ page }) => {
  await openItems(page);
  await page.route("**/api/extract", (route) => route.fulfill({ status: 503, json: { ok: false, reason: "no_key" } }));

  await page.getByRole("button", { name: r.paste }).click();
  await page.getByLabel(r.pasteLabel).fill("1 x 5KVA 48V inverter N650,000");
  await page.getByRole("button", { name: r.pasteSend }).click();
  await expect(page.getByText(r.error.resting)).toBeVisible();

  await page.setViewportSize({ width: 320, height: 700 });
  await noSideScroll(page);
  await page.getByRole("button", { name: r.manual }).click();
  const inManual = await page.evaluate(() => !!document.activeElement?.closest(".manual"));
  expect(inManual).toBe(true);
  // The hand-entry form is unchanged: nothing was read, so the starting lines are still empty.
  await expect(page.locator(".line--check")).toHaveCount(0);
});

test("an unconfirmed read line keeps the buyer on step 1 even when the URL asks for a later step", async ({ page }) => {
  await openItems(page);
  await page.route("**/api/extract", (route) => route.fulfill({ json: { ok: true, reading: fixture, cached: false, servedBy: "fixture" } }));
  await page.locator('input[data-reader="file"]').setInputFiles({ name: "quote.png", mimeType: "image/png", buffer: Buffer.from("not a real photo") });
  await expect(page.locator(".line--check")).toHaveCount(1);

  // Typing the result or home step into the address bar (or reloading it) does not get past the waiting line.
  for (const later of ["result", "home"]) {
    await page.goto(`/check?step=${later}`);
    await expect(page.locator(".flow")).toHaveAttribute("data-ready", "yes");
    await expect(page.locator(".flow")).toHaveAttribute("data-step", "items");
    await expect(page.locator(".step [role=alert]")).toHaveText(r.needConfirm);
    await expect(page.locator(".line--check")).toHaveCount(1);
    await expect(page).toHaveURL(/step=items/);
    await expect(page.getByRole("heading", { level: 1 })).not.toContainText(en.verdict.dont_pay_yet);
  }

  await page.getByRole("button", { name: r.confirm }).click();
  await expect(page.locator(".step [role=alert]")).toHaveCount(0);
  await page.getByRole("button", { name: en.check.items.next }).click();
  await expect(page).toHaveURL(/step=home/);
  await page.getByRole("button", { name: en.preset.family_house }).click();
  await page.getByLabel(en.check.home.city).selectOption("lagos");
  await page.getByRole("button", { name: en.check.home.next }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(en.verdict.dont_pay_yet);
});

// "No quote to hand? Try ours": our made-up quote photo goes to the reader in one tap. The reader is answered here (by the
// fixture, then by "resting"), so no model is called; the live read is checked against the deployed site separately.
test.describe("Try ours", () => {
  const thumbLoaded = (page: Page) =>
    page.locator(".reader__photo img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);

  test("sends our photo, fills the lines and shows the photo beside them", async ({ page }) => {
    await openItems(page);
    const sent: string[] = [];
    await page.route("**/api/extract", async (route) => {
      sent.push(route.request().postDataBuffer()?.toString("latin1") ?? "");
      await route.fulfill({ json: { ok: true, reading: fixture, cached: false, servedBy: "fixture" } });
    });
    await page.getByRole("button", { name: r.ours }).click();
    await expect(page.getByRole("status").filter({ hasText: r.oursDone.replace("{count}", "4") })).toBeVisible();
    expect(sent).toHaveLength(1);
    expect(sent[0]!).toContain('filename="quote-a.jpg"');
    expect(sent[0]!).toContain("image/jpeg");
    await expect(page.getByRole("img", { name: r.oursAlt })).toBeVisible();
    await expect.poll(() => thumbLoaded(page)).toBe(true);
    await expect(page.locator(".reader__saved")).toHaveCount(0);
    await noSideScroll(page);
  });

  test("when the reader rests, the saved reading fills 4 lines and says it is saved", async ({ page }) => {
    await openItems(page);
    await page.route("**/api/extract", (route) => route.fulfill({ status: 503, json: { ok: false, reason: "no_key" } }));
    await page.setViewportSize({ width: 320, height: 700 });
    await page.getByRole("button", { name: r.ours }).click();
    await expect(page.getByRole("status").filter({ hasText: r.oursDone.replace("{count}", "4") })).toBeVisible();
    await expect(page.locator(".reader__saved")).toContainText(r.oursSaved.split("{date}")[0]!.trim());
    await expect.poll(() => thumbLoaded(page)).toBe(true);
    await noSideScroll(page);

    await page.getByRole("button", { name: en.check.items.next }).click();
    await page.getByRole("button", { name: en.preset.family_house }).click();
    await page.getByLabel(en.check.home.city).selectOption("lagos");
    await page.getByRole("button", { name: en.check.home.next }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(en.verdict.dont_pay_yet);
  });
});
