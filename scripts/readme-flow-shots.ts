// Take the four phone pictures for the README's "Screenshots" section from the live site, on an iPhone 13 (WebKit), by
// clicking through the path a judge takes: the landing page, the quote reader's lines after "No quote to hand? Try ours",
// the result for made-up sample A, and Ask FitCarry answering "What if I add a 1 HP AC?". Run by hand after a deploy that
// changes one of those screens:
//   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/readme-flow-shots.ts [base-url]
// File names and the waits live in config/screenshots.json "flow". The site's commit is read before and after the run so a
// deploy in the middle is caught. The reader and Ask may call the model once each (both cache their answers).
import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { devices, webkit, type Page } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] ?? "https://fitcarry.sasateguh.com";
const en = JSON.parse(readFileSync(join(root, "messages", "en.json"), "utf8"));
type Flow = { dir: string; files: { home: string; confirm: string; result: string; ask: string }; settleMs: number; answerTimeoutMs: number };
const flow = (JSON.parse(readFileSync(join(root, "config", "screenshots.json"), "utf8")) as { flow: Flow }).flow;
const outDir = join(root, flow.dir);

async function deployedCommit(): Promise<string> {
  const health = (await (await fetch(new URL("/api/health", base))).json()) as { commit?: string };
  const sha = health.commit?.split("-")[0];
  if (!sha) throw new Error(`no commit on ${base}/api/health`);
  return sha;
}

async function snap(page: Page, file: string): Promise<void> {
  await page.waitForTimeout(flow.settleMs);
  const path = join(outDir, file);
  await page.screenshot({ path });
  console.log(`saved ${path}`);
}

async function noSideScroll(page: Page, where: string): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 0) throw new Error(`${where} scrolls sideways by ${overflow}px`);
}

await mkdir(outDir, { recursive: true });
const before = await deployedCommit();
const browser = await webkit.launch();
try {
  const context = await browser.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 2, colorScheme: "light" });
  const page = await context.newPage();

  // 1. Landing page, as a judge opens it.
  await page.goto(base, { waitUntil: "networkidle" });
  await noSideScroll(page, "landing");
  await snap(page, flow.files.home);

  // 2. The quote reader: "Check my quote" -> "No quote to hand? Try ours" -> the read lines, one marked "Check this".
  await page.getByRole("link", { name: en.landing.hero.check }).first().click();
  await page.waitForURL(/\/check/);
  await page.getByRole("button", { name: en.check.reader.ours }).click();
  // The form has an empty hand-entry line before the reading lands, so wait for the reader's own message instead.
  await page.locator(".line__read").first().waitFor({ timeout: flow.answerTimeoutMs });
  const unsure = page.locator(".line--check").first();
  const target = (await unsure.count()) > 0 ? unsure : page.locator(".line").filter({ has: page.locator(".line__read") }).first();
  await target.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await noSideScroll(page, "reader lines");
  await snap(page, flow.files.confirm);

  // 3. The result for sample A, opened from the landing page's sample button.
  await page.goto(base, { waitUntil: "networkidle" });
  await page.locator('a[data-sample="a"]').first().click();
  await page.waitForURL(/\/check\?step=result$/);
  await page.locator("article.card").first().waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await noSideScroll(page, "result");
  await snap(page, flow.files.result);

  // 4. Ask FitCarry answers the 1 HP AC chip from the engine's numbers.
  await page.getByRole("button", { name: en.ask.chips.ac }).click();
  const answer = page.locator(".ask__a");
  await answer.waitFor({ timeout: flow.answerTimeoutMs });
  await page.waitForFunction(() => (document.querySelector(".ask__a")?.textContent ?? "").trim().length > 40, null, { timeout: flow.answerTimeoutMs });
  await page.locator(".ask").evaluate((el) => el.scrollIntoView({ block: "start" }));
  await noSideScroll(page, "ask");
  await snap(page, flow.files.ask);
} finally {
  await browser.close();
}
const after = await deployedCommit();
if (before !== after) throw new Error(`the site changed from ${before} to ${after} during the run; take the pictures again`);
console.log(`pictures taken from ${after}`);
