// Take the README and landing-page screenshots from the live site: made-up sample A opened on its result, on a desktop
// browser and on an iPhone 13 (WebKit). README pictures go to docs/media; the landing page's device frames read one
// picture per language from public/landing (paths in config/landing.json). The script clicks through the real path (landing page -> sample button -> result), so the
// pictures show what a judge sees. Run by hand after a deploy that changes the result page:
//   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/readme-shots.ts [base-url] [locale,locale]
// With a locale list, only those landing pictures are taken (the README pictures are left as they are).
import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices, webkit, type Browser, type BrowserContextOptions } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] ?? "https://fitcarry.sasateguh.com";
const docsDir = join(root, "docs", "media");
const landingDir = join(root, "public", "landing");
const site = JSON.parse(readFileSync(join(root, "config", "site.json"), "utf8")) as { locales: string[]; localeCookie: string };
const only = process.argv[3]?.split(",").filter(Boolean);
const locales = only ?? site.locales;
const sample = "a";
// The verdict banner fades in over about half a second; wait past it so the picture is not caught mid-fade.
const settleMs = 900;

type Shot = { file: string; launch: () => Promise<Browser>; context: BrowserContextOptions; fullPage: boolean; locale?: string };

const devicesShots: Shot[] = [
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

// The README keeps English pictures; the landing page gets one picture per language.
const shots: Shot[] = [
  ...(only ? [] : devicesShots.map((s) => ({ ...s, file: join(docsDir, s.file) }))),
  ...locales.flatMap((locale) =>
    devicesShots.map((s) => ({ ...s, locale, file: join(landingDir, s.file.replace(".png", `-${locale}.png`)) })),
  ),
];

async function take(shot: Shot): Promise<void> {
  const browser = await shot.launch();
  try {
    const context = await browser.newContext(shot.context);
    if (shot.locale) await context.addCookies([{ name: site.localeCookie, value: shot.locale, url: base }]);
    const page = await context.newPage();
    await page.goto(base, { waitUntil: "networkidle" });
    await page.locator(`a[data-sample="${sample}"]`).first().click();
    await page.waitForURL(/\/check\?step=result$/);
    await page.locator("article.card").first().waitFor();
    await page.waitForTimeout(settleMs);
    // A local `next dev` run draws its dev badge in the corner; it never ships, so keep it out of the picture.
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const path = shot.file;
    await page.screenshot({ path, fullPage: shot.fullPage });
    console.log(`saved ${path}`);
  } finally {
    await browser.close();
  }
}

await mkdir(docsDir, { recursive: true });
await mkdir(landingDir, { recursive: true });
for (const shot of shots) await take(shot);
