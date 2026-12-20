// Walk the judge's path on the live site in WebKit on an iPhone 13 and report every page error on the way: the landing
// page's "Try a sample" run inside the phone, "Open the full check" on sample A's result, Ask FitCarry's 1 HP AC chip (a
// real answer, which the site caches), a share link, and that link opened read only. Run by hand after a deploy:
//   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/live-flow.ts [base-url]
// Exits 1 on a page error, a side scroll or a missing step. Add the run's minutes to data/own-runs.json afterwards.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { devices, webkit, type Page } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] ?? "https://fitcarry.sasateguh.com";
const en = JSON.parse(readFileSync(join(root, "messages", "en.json"), "utf8"));
const waitMs = 60_000;

const commit = async () => ((await (await fetch(new URL("/api/health", base))).json()) as { commit?: string }).commit ?? "?";
const steps: { step: string; ms: number; note?: string }[] = [];
const errors: string[] = [];

async function step(page: Page, name: string, run: () => Promise<string | void>): Promise<void> {
  const start = Date.now();
  const note = await run();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 0) errors.push(`${name}: side scroll ${overflow}px`);
  steps.push({ step: name, ms: Date.now() - start, ...(note ? { note } : {}) });
}

const before = await commit();
const browser = await webkit.launch();
try {
  const context = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror ${page.url()}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console ${page.url()}: ${m.text()}`); });

  await step(page, "landing", async () => { await page.goto(base, { waitUntil: "networkidle" }); });
  await step(page, "try a sample in the phone", async () => {
    await page.locator("a[data-hero-try]").first().click();
    await page.getByRole("link", { name: en.landing.try.open }).first().waitFor({ timeout: waitMs });
  });
  await step(page, "result for sample A", async () => {
    await page.getByRole("link", { name: en.landing.try.open }).first().click();
    await page.waitForURL(/\/check/, { timeout: waitMs });
    await page.getByRole("button", { name: en.ask.chips.ac }).waitFor({ timeout: waitMs });
    return (await page.getByRole("heading", { level: 1 }).innerText()).replace(/\s+/g, " ");
  });
  await step(page, "Ask: 1 HP AC chip", async () => {
    const reply = page.waitForResponse((r) => r.url().includes("/api/ask"), { timeout: waitMs });
    await page.getByRole("button", { name: en.ask.chips.ac }).click();
    const res = await reply;
    await page.waitForFunction(() => (document.querySelector(".ask__a")?.textContent ?? "").trim().length > 40, null, { timeout: waitMs });
    const body = (await res.json()) as { guarded?: boolean; cached?: boolean };
    return `HTTP ${res.status()} guarded=${body.guarded} cached=${body.cached}`;
  });
  let link = "";
  await step(page, "make a share link", async () => {
    await page.getByRole("button", { name: en.share.make }).click();
    const field = page.getByLabel(en.share.linkLabel);
    await field.waitFor({ timeout: waitMs });
    link = await field.inputValue();
    return new URL(link).pathname.replace(/[^/]+$/, "…");
  });
  await step(page, "open the share link", async () => {
    await page.goto(link, { waitUntil: "networkidle" });
    await page.getByRole("note").waitFor({ timeout: waitMs });
    return (await page.getByRole("heading", { level: 1 }).innerText()).replace(/\s+/g, " ");
  });
} catch (e) {
  errors.push(`step failed after "${steps.at(-1)?.step ?? "start"}": ${(e as Error).message.split("\n")[0]}`);
} finally {
  await browser.close();
}
const after = await commit();
if (before !== after) errors.push(`the site changed during the run: ${before} → ${after}`);
console.log(JSON.stringify({ base, commit: after, browser: "webkit iPhone 13", steps, errors }, null, 1));
process.exit(errors.length ? 1 : 0);
