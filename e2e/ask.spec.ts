import { expect, test, type Page } from "@playwright/test";
import en from "../messages/en.json";

// Ask FitCarry under sample A's result, with /api/ask answered by a frozen reply. The suggested question is sent with the
// tab's answers, the answer is shown, and "Apply this change" re-runs the engine in the browser (the AC appears in the
// appliance step). No model is called. Against a server where AI is off, these tests are skipped.

const a = en.ask;

async function openSampleA(page: Page) {
  await page.goto("/check?sample=a");
  await expect(page).toHaveURL(/step=result/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(en.verdict.dont_pay_yet);
  test.skip((await page.locator(".ask").count()) === 0, "Ask FitCarry is off on this server");
}

async function noSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("a suggested question gets an answer, and Apply this change adds the AC to the buyer's appliances", async ({ page }) => {
  await openSampleA(page);
  const sent: { question: string; draft: { loads: { id: string }[] } }[] = [];
  const reply = "With a 1 HP AC the inverter still fails.";
  await page.route("**/api/ask", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({
      json: { ok: true, answer: reply, guarded: false, change: { addLoads: [{ applianceId: "ac_1hp", qty: 1 }], removeLoads: [], nightHours: null, grid: null, items: [] } },
    });
  });

  await page.getByRole("button", { name: a.chips.ac }).click();
  await expect(page.locator(".ask__a")).toHaveText(reply);
  expect(sent).toHaveLength(1);
  expect(sent[0]!.question).toBe(a.chips.ac);
  expect(sent[0]!.draft.loads.some((l) => l.id === "ac_1hp")).toBe(false);
  await noSideScroll(page);

  await page.getByRole("button", { name: a.apply }).click();
  await expect(page.getByRole("status").filter({ hasText: a.applied })).toBeFocused();
  // The applied change is the buyer's own quote now: the made-up note is gone and the appliance list has the AC.
  await expect(page.locator(".sample-note")).toHaveCount(0);
  await page.getByRole("button", { name: en.check.result.editHome }).click();
  await expect(page.locator(".selected__name").filter({ hasText: en.appliance.ac_1hp })).toContainText("1 ×");
});

test("a typed question that is refused for today's limit gets a plain message, and the checks stay", async ({ page }) => {
  await openSampleA(page);
  await page.route("**/api/ask", (route) => route.fulfill({ status: 429, json: { ok: false, reason: "ip" } }));
  await page.getByLabel(a.label).fill("What if I only need 8 hours at night?");
  await page.getByRole("button", { name: a.send, exact: true }).click();
  await expect(page.locator(".ask [role=alert]")).toHaveText(a.error.limit);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(en.verdict.dont_pay_yet);
  await noSideScroll(page);
});

test("every Ask control is at least 44 by 44 pixels", async ({ page }) => {
  await openSampleA(page);
  const small = await page.locator(".ask button, .ask input").evaluateAll((els) =>
    els.map((e) => e.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length,
  );
  expect(small).toBe(0);
});
