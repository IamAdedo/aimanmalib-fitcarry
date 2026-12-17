// Captures for the v4 cut of the demo film, from the REAL live site (no mock-ups), beside the earlier captures of video/tangkap.mjs:
// - the photo "No quote to hand? Try ours" sends to the live reader (saved byte for byte as assets/try-photo.jpg), and what the reader
//   read from it, on an iPhone 13 (WebKit);
// - Compare opened on the real pair from one installer (/check?compare=<pair>), at 1280 px (Chromium).
// video/assets/tangkap-v4.json records the URL, the deployed commit, the time, what the reader said and the two Compare verdicts, and
// the page positions the film scrolls to. A photo read before is answered from the reader's cache, so a re-run costs at most one read.
//   node video/tangkap-v4.mjs https://fitcarry.sasateguh.com
import { webkit, chromium, devices } from "@playwright/test";
import { writeFileSync } from "node:fs";
import checkConfig from "../config/check.json" with { type: "json" };

const base = process.argv[2] ?? "https://fitcarry.sasateguh.com";
const pair = checkConfig.compare.realPairs[0];
const out = new URL("./assets/", import.meta.url).pathname;
const wait = { timeout: 60000 };
const shots = [];
const errors = [];

async function shoot(target, name, opts = {}) {
  await target.screenshot({ path: out + name, ...opts });
  shots.push(name);
}

const top = (p, sel) => p.locator(sel).first().evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));

async function reader() {
  const b = await webkit.launch();
  const ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  const photo = await (await fetch(base + checkConfig.tryOurs.photo)).arrayBuffer();
  writeFileSync(out + "try-photo.jpg", Buffer.from(photo));
  await p.goto(base + "/check?step=items");
  await p.locator('.flow[data-ready="yes"]').waitFor(wait);
  const button = p.locator('[data-reader="ours"]');
  await button.scrollIntoViewIfNeeded();
  await p.evaluate(() => window.scrollBy(0, -200));
  await p.waitForTimeout(600);
  const box = await button.boundingBox();
  await button.click();
  const done = p.locator(".reader__done");
  await done.waitFor({ timeout: 120000 });
  const tryStatus = (await done.locator("p").allInnerTexts()).map((t) => t.trim()).join(" ");
  await p.waitForTimeout(1000);
  // Viewport shots at two scroll positions (a full-page WebKit shot paints the sticky Continue bar mid-page).
  const at = async (loc, name) => {
    await loc.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90));
    await p.waitForTimeout(700);
    await shoot(p, name);
  };
  await at(p.locator(".reader__photo"), "p-try-read.png");
  await at(p.getByText(/^On the quote:/).first(), "p-try-lines.png");
  const lines = await p.getByText(/^On the quote:/).count();
  await b.close();
  return { tryStatus, tryLive: /^Read \d+ lines from our made-up quote/.test(tryStatus) && !/resting/.test(tryStatus), tryButton: box && { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) }, tryLinesShown: lines };
}

async function compare() {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(`${base}/check?compare=${pair}`);
  await p.locator("h1").waitFor(wait);
  await p.waitForTimeout(1500);
  await shoot(p, "d-compare-full.png", { fullPage: true });
  const verdicts = await p.locator(".vs-quote__verdict").allInnerTexts();
  const head = (await p.locator("h1").innerText()).trim();
  const bars = await top(p, "#vs-checks-title");
  await b.close();
  return { comparePair: pair, compareHeading: head, compareVerdicts: verdicts.map((v) => v.trim()).filter(Boolean), comparePos: { bars } };
}

const health = await (await fetch(base + "/api/health")).json();
const r = await reader();
const c = await compare();
const rec = { base, commit: health.commit ?? null, capturedUtc: new Date().toISOString(), ...r, ...c, pageErrors: errors, shots };
writeFileSync(out + "tangkap-v4.json", JSON.stringify(rec, null, 2) + "\n");
console.log(JSON.stringify(rec, null, 1));
