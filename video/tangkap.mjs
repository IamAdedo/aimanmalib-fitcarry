// Captures the REAL live site for the demo film (no mock-ups): every PNG in video/assets/ comes from one run of this script
// against the deployed site, and video/assets/tangkap.json records the URL, the deployed commit and the time.
//   node video/tangkap.mjs https://fitcarry.sasateguh.com
import { webkit, chromium, devices } from "@playwright/test";
import { writeFileSync } from "node:fs";

const base = process.argv[2] ?? "https://fitcarry.sasateguh.com";
const out = new URL("./assets/", import.meta.url).pathname;
const shots = [];
const wait = { timeout: 60000 };

async function shoot(target, name, opts = {}) {
  await target.screenshot({ path: out + name, ...opts });
  shots.push(name);
}

async function result(p, sample, prefix = "") {
  await p.goto(`${base}${prefix}/check?sample=${sample}`);
  await p.waitForURL(/step=result/, wait);
  await p.locator("h1").waitFor(wait);
  await p.waitForTimeout(1200);
}

async function phone() {
  const b = await webkit.launch();
  const ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(base + "/");
  await p.locator("h1").waitFor(wait);
  await p.waitForTimeout(1500);
  await shoot(p, "p-landing.png");
  await p.goto(base + "/check?step=items");
  await p.locator('.flow[data-ready="yes"]').waitFor(wait);
  await p.locator('a[data-sample="a"]').scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  await shoot(p, "p-step1.png");
  await p.locator('a[data-sample="a"]').click();
  await p.waitForURL(/step=result/, wait);
  await p.locator("h1").waitFor(wait);
  await p.waitForTimeout(1200);
  await shoot(p, "p-result.png");
  await shoot(p, "p-result-full.png", { fullPage: true });
  await shoot(p.locator(".chart").first(), "p-chart.png");
  await shoot(p.locator(".fix").first(), "p-fix.png");
  await shoot(p.locator(".questions").first(), "p-questions.png");
  const make = p.getByRole("button", { name: "Make a share link" });
  await make.scrollIntoViewIfNeeded();
  await make.click();
  await p.locator("#share-url").waitFor(wait);
  await p.waitForTimeout(500);
  await shoot(p.locator(".share").first(), "p-share.png");
  const shared = new URL(await p.locator("#share-url").inputValue()).pathname;
  await p.goto(base + shared);
  await p.locator("h1").waitFor(wait);
  await p.waitForTimeout(1200);
  await shoot(p, "p-shared.png");
  await result(p, "b");
  await shoot(p, "p-result-b.png");
  await p.goto(base + "/");
  await p.locator("h1").waitFor(wait);
  await p.getByRole("link", { name: "Pidgin (beta)" }).first().click();
  await p.waitForFunction(() => document.documentElement.lang === "pcm", null, wait);
  await p.waitForTimeout(1500);
  await shoot(p, "p-pcm-landing.png");
  await p.locator('a[data-sample="a"]').first().click();
  await p.waitForURL(/step=result/, wait);
  await p.waitForTimeout(1200);
  await shoot(p, "p-pcm-result.png");
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await b.close();
  return { shared, overflow };
}

async function desktop() {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  const p = await ctx.newPage();
  await result(p, "a");
  await shoot(p, "d-result.png");
  await shoot(p, "d-result-full.png", { fullPage: true });
  const card = p.locator("article.card").filter({ has: p.locator("details.card__how") }).nth(2);
  await card.locator("details.card__how > summary").click();
  await p.waitForTimeout(500);
  await shoot(card, "d-numbers.png");
  await b.close();
}

const health = await (await fetch(base + "/api/health")).json();
const ph = await phone();
await desktop();
writeFileSync(out + "tangkap.json", JSON.stringify({ base, commit: health.commit ?? null, capturedUtc: new Date().toISOString(), shareLink: ph.shared, overflow: ph.overflow, shots }, null, 2) + "\n");
console.log("captured", shots.length, "commit", health.commit, "overflow", ph.overflow);
