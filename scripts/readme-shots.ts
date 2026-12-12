// Take the README screenshots from the live site: made-up sample A opened on its result, on a desktop browser and on
// an iPhone 13 (WebKit). The script clicks through the real path (landing page -> sample button -> result), so the
// pictures show what a judge sees. Run by hand after a deploy that changes the result page:
//   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/readme-shots.ts [base-url]
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices, webkit, type Browser, type BrowserContextOptions } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] ?? "https://fitcarry.sasateguh.com";
const outDir = join(root, "docs", "media");
const sample = "a";
// The verdict banner fades in over about half a second; wait past it so the picture is not caught mid-fade.
const settleMs = 900;

type Shot = { file: string; launch: () => Promise<Browser>; context: BrowserContextOptions; fullPage: boolean };

const shots: Shot[] = [
  {
    file: "result-desktop.png",
    launch: () => chromium.launch(),
    context: { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 },
    fullPage: false,
  },
  {
    file: "result-phone.png",
    launch: () => webkit.launch(),
    context: { ...devices["iPhone 13"], deviceScaleFactor: 2 },
    fullPage: false,
  },
];

async function take(shot: Shot): Promise<void> {
  const browser = await shot.launch();
  try {
    const page = await (await browser.newContext(shot.context)).newPage();
    await page.goto(base, { waitUntil: "networkidle" });
    await page.locator(`a[data-sample="${sample}"]`).first().click();
    await page.waitForURL(/\/check\?step=result$/);
    await page.locator("article.card").first().waitFor();
    await page.waitForTimeout(settleMs);
    const path = join(outDir, shot.file);
    await page.screenshot({ path, fullPage: shot.fullPage });
    console.log(`saved ${path}`);
  } finally {
    await browser.close();
  }
}

await mkdir(outDir, { recursive: true });
for (const shot of shots) await take(shot);
