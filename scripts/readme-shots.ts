// Take the README and landing-page screenshots from the live site: made-up sample A opened on its result, on a desktop
// browser and on an iPhone 13 (WebKit). README pictures go to docs/media; the landing page's device frames read one
// picture per language from public/landing (paths in config/landing.json), and so do the three phones of "How it works": the
// line read after "No quote to hand? Try ours" (the reading is cached, so it costs nothing), the family house, and the
// result. The large pieces of "What you get" (config/landing.json crops) are cut out of the same result page, with the
// places of their numbered tabs measured into data/landing-crops.json. The script clicks through the real path (landing page -> sample button -> result), so the
// pictures show what a judge sees. Each landing picture is taken twice, in the light and the dark colour scheme. Run by hand
// after a deploy that changes the result page:
//   npm run shots -- [base-url] [locale,locale]
// With a locale list, only those landing pictures are taken (the README pictures are left as they are).
// A full run also writes data/screenshots.json: the commit the site reported on /api/health and the sha256 of the font and
// colour files (config/screenshots.json "inputs") at that commit. tests/screenshots.test.ts fails when those files change
// after the pictures were taken, so a font or colour change cannot ship with pictures of the old look.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { makeWebp } from "./landing-webp";
import { readFileSync, writeFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices, webkit, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] ?? "https://fitcarry.sasateguh.com";
const docsDir = join(root, "docs", "media");
const landingDir = join(root, "public", "landing");
const site = JSON.parse(readFileSync(join(root, "config", "site.json"), "utf8")) as { locales: string[]; localeCookie: string };
const landing = JSON.parse(readFileSync(join(root, "config", "landing.json"), "utf8")) as {
  steps: StepKind[];
  gets: CropKind[];
  shots: { locales: string[] } & Record<StepKind, { file: string; dark: string; scroll: { to: string; above: number } }>;
  crops: Record<CropKind, Crop>;
};
type CropKind = "verdict" | "checks" | "year";
type Crop = { file: string; dark: string; of: string; open?: string; pad?: number; marks: Record<string, string> };
type StepKind = "quote" | "home" | "result";
const only = process.argv[3]?.split(",").filter(Boolean);
// Languages listed in config/landing.json shots.locales have their own pictures; the others show the default language's.
const locales = only ?? landing.shots.locales;
const sample = "a";
// The verdict banner fades in over about half a second; wait past it so the picture is not caught mid-fade.
const settleMs = 900;
const readTimeoutMs = 90_000;

type Shot = { file: string; launch: () => Promise<Browser>; context: BrowserContextOptions; fullPage: boolean; locale?: string; step?: StepKind; crop?: CropKind };
const schemes = [
  { suffix: "", colorScheme: "light" },
  { suffix: "-dark", colorScheme: "dark" },
] as const;

// The desktop picture is for the README only; the landing page shows the phone.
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

// The README keeps English light pictures; the landing page gets a light and a dark picture per language.
const shots: Shot[] = [
  ...(only ? [] : devicesShots.map((s) => ({ ...s, file: join(docsDir, s.file), context: { ...s.context, colorScheme: "light" as const } }))),
  ...locales.flatMap((locale) =>
    schemes.flatMap(({ suffix, colorScheme }) =>
      devicesShots.slice(1).map((s) => ({
        ...s,
        locale,
        context: { ...s.context, colorScheme },
        file: join(landingDir, s.file.replace(".png", `-${locale}${suffix}.png`)),
      })),
    ),
  ),
  ...locales.flatMap((locale) =>
    schemes.flatMap(({ suffix, colorScheme }) =>
      landing.steps.map((step) => ({
        step,
        locale,
        launch: () => webkit.launch(),
        context: { ...devices["iPhone 13"], deviceScaleFactor: 2, colorScheme },
        fullPage: false,
        file: join(root, "public", landing.shots[step][suffix ? "dark" : "file"].replace("{locale}", locale)),
      })),
    ),
  ),
  ...locales.flatMap((locale) =>
    schemes.flatMap(({ suffix, colorScheme }) =>
      landing.gets.map((crop) => ({
        crop,
        locale,
        launch: () => webkit.launch(),
        context: { ...devices["iPhone 13"], colorScheme },
        fullPage: false,
        file: join(root, "public", landing.crops[crop][suffix ? "dark" : "file"].replace("{locale}", locale)),
      })),
    ),
  ),
];

/** A tap before the form has hydrated does nothing, so wait until it says it is ready. */
const ready = (page: Page) => page.locator('.flow[data-ready="yes"]').waitFor({ timeout: readTimeoutMs });

/** Opens the screen a picture shows, by the path a visitor takes. */
async function open(page: Page, step?: StepKind): Promise<void> {
  if (step === "quote") {
    await page.goto(new URL("/check?step=items", base).href, { waitUntil: "networkidle" });
    await ready(page);
    await page.locator("button.reader__ours").click();
    await page.locator(".line__read").first().waitFor({ timeout: readTimeoutMs });
    return;
  }
  await page.goto(base, { waitUntil: "networkidle" });
  await page.locator(`a[data-sample="${sample}"]`).first().click();
  await page.waitForURL(/\/check\?step=result$/);
  await page.locator("article.card").first().waitFor();
  // The home behind that result: the family house the sample was checked against.
  if (step === "home") {
    await page.goto(new URL("/check?step=home", base).href, { waitUntil: "networkidle" });
    await ready(page);
    await page.locator(".preset--on").waitFor();
  }
}

type CropRecord = { width: number; height: number; marks: Record<string, number> };
const cropsFile = join(root, "data", "landing-crops.json");
const cropRecords: Record<string, CropRecord> = only ? (JSON.parse(readFileSync(cropsFile, "utf8")) as { crops: Record<string, CropRecord> }).crops : {};

/** Cuts one part out of the page, and notes how far down each numbered tab belongs (percent of the height, at the middle
 *  of the mark's first line). */
async function takeCrop(page: Page, crop: Crop, path: string): Promise<void> {
  const part = page.locator(crop.of);
  if (crop.open) await part.locator(crop.open).click();
  await page.mouse.move(0, 0);
  const pad = crop.pad ?? 0;
  const box = await part.evaluate((el, gap) => {
    const b = el.getBoundingClientRect();
    // Whole pixels outwards: cut at a fraction, the bottom border is lost.
    const y = Math.floor(b.top + window.scrollY - gap);
    return { x: b.left + window.scrollX - gap, y, width: b.width + gap * 2, height: Math.ceil(b.bottom + window.scrollY + gap) - y };
  }, pad);
  const marks: Record<string, number> = {};
  for (const [id, selector] of Object.entries(crop.marks)) {
    const middle = await part.locator(selector).first().evaluate((el) => {
      // The first line of its words: an icon may sit on a line of its own above them.
      const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode();
      const range = document.createRange();
      if (text) range.selectNodeContents(text);
      const b = (text && range.getClientRects()[0]) || el.getBoundingClientRect();
      return b.top + window.scrollY + b.height / 2;
    });
    marks[id] = Math.round(((middle - box.y) / box.height) * 1000) / 10;
  }
  const bytes = await page.screenshot({ path, fullPage: true, clip: box });
  cropRecords[path.slice(join(root, "public").length)] = { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), marks };
}

async function take(shot: Shot): Promise<void> {
  const browser = await shot.launch();
  try {
    const context = await browser.newContext(shot.context);
    if (shot.locale) await context.addCookies([{ name: site.localeCookie, value: shot.locale, url: base }]);
    const page = await context.newPage();
    await open(page, shot.step);
    if (shot.step) {
      const { to, above } = landing.shots[shot.step].scroll;
      await page.locator(to).first().evaluate((el, gap) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - gap), above);
    }
    await page.waitForTimeout(settleMs);
    // A local `next dev` run draws its dev badge in the corner; it never ships, so keep it out of the picture.
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const path = shot.file;
    if (shot.crop) await takeCrop(page, landing.crops[shot.crop], path);
    else await page.screenshot({ path, fullPage: shot.fullPage });
    console.log(`saved ${path}`);
  } finally {
    await browser.close();
  }
}

// Which deploy the pictures come from, read before and after so a deploy mid-run is caught.
async function deployedCommit(): Promise<string> {
  const health = (await (await fetch(new URL("/api/health", base))).json()) as { commit?: string };
  const sha = health.commit?.split("-")[0];
  if (!sha) throw new Error(`no commit on ${base}/api/health`);
  return sha;
}

async function main(): Promise<void> {
  await mkdir(docsDir, { recursive: true });
  await mkdir(landingDir, { recursive: true });
  const before = await deployedCommit();
  for (const shot of shots) await take(shot);
  const after = await deployedCommit();
  if (before !== after) throw new Error(`the site changed from ${before} to ${after} during the run; take the pictures again`);
  writeFileSync(
    cropsFile,
    `${JSON.stringify({ _doc: "Written by scripts/readme-shots.ts; do not edit. The size of each 'What you get' picture and how far down its numbered tabs sit, in percent of its height.", crops: cropRecords }, null, 2)}\n`,
  );
  if (!only) {
    const { inputs } = JSON.parse(readFileSync(join(root, "config", "screenshots.json"), "utf8")) as { inputs: string[] };
    const at = (file: string) => execFileSync("git", ["show", `${after}:${file}`], { cwd: root });
    const record = {
      _doc: "Written by scripts/readme-shots.ts; do not edit. The deploy the landing and README pictures were taken from, and the sha256 of the font and colour files at that commit.",
      commit: after,
      takenAt: new Date().toISOString(),
      inputs: Object.fromEntries(inputs.map((file) => [file, createHash("sha256").update(at(file)).digest("hex")])),
      pictures: shots.map((s) => s.file.slice(root.length + 1)),
    };
    writeFileSync(join(root, "data", "screenshots.json"), `${JSON.stringify(record, null, 2)}\n`);
    console.log(`recorded data/screenshots.json for ${after}`);
  }
  // The landing page serves WebP copies of these pictures (ADR 0045); make them from the new PNGs.
  await makeWebp(root);
  console.log("made the landing WebP copies (data/landing-webp.json)");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
