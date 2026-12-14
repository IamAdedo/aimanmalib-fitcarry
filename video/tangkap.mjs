// Captures the REAL live site for the demo film (no mock-ups): every PNG in video/assets/ comes from one run of this script
// against the deployed site, and video/assets/tangkap.json records the URL, the deployed commit and the time.
// The quote photo read on screen is video/assets/quote-photo.png, a made-up quote (its header says so). A photo read before is
// answered from the reader's cache, so a re-run costs at most one quote read and one Ask question.
//   node video/tangkap.mjs https://fitcarry.sasateguh.com
import { webkit, chromium, devices } from "@playwright/test";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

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

// Photo -> the quote reader on the live site -> the lines to confirm -> the result; then one Ask chip on that result.
async function readerAndAsk() {
  const b = await webkit.launch();
  const ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(base + "/check?step=items");
  await p.locator('.flow[data-ready="yes"]').waitFor(wait);
  await p.locator(".reader").scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  await shoot(p, "p-reader.png");
  await p.locator('input[data-reader="file"]').setInputFiles(out + "quote-photo.png");
  const status = p.getByRole("status").filter({ hasText: /^Read \d+ lines/ });
  await status.waitFor({ timeout: 120000 });
  const readStatus = (await status.innerText()).trim();
  await status.scrollIntoViewIfNeeded();
  await p.waitForTimeout(800);
  await shoot(p, "p-read.png");
  await shoot(p, "p-read-full.png", { fullPage: true });
  const checks = p.getByRole("button", { name: "This line is right" });
  while ((await checks.count()) > 0) await checks.first().click();
  await p.getByRole("button", { name: "Continue to your home" }).click();
  await p.getByRole("button", { name: "Family house" }).click();
  await p.getByLabel("City", { exact: true }).selectOption("lagos");
  await p.getByRole("button", { name: "Check this quote" }).click();
  await p.waitForURL(/step=result/, wait);
  await p.locator("h1").waitFor(wait);
  await p.waitForTimeout(1200);
  await shoot(p, "p-read-result.png");
  const readVerdict = (await p.locator("h1").innerText()).trim();
  await p.locator(".ask").scrollIntoViewIfNeeded();
  await p.locator('.ask__chip[data-chip="ac"]').click();
  // Ask has a per-IP daily cap (config/limits.json). When it is used up, p-ask.png keeps the last live answer and
  // tangkap.json says so (askFrom), so the film never shows an answer the live site did not give.
  const answer = p.locator(".ask__a"), refused = p.locator(".ask [role=alert]");
  await answer.or(refused).first().waitFor({ timeout: 90000 });
  if (await refused.count()) {
    await b.close();
    return { readStatus, readVerdict, askFrom: prev.askFrom ?? null, askAnswer: prev.askAnswer ?? null, askBlocked: (await refused.innerText().catch(() => "")) || "limit" };
  }
  await p.locator(".ask").scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  await shoot(p.locator(".ask").first(), "p-ask.png");
  const askAnswer = (await answer.innerText()).trim();
  await b.close();
  return { readStatus, readVerdict, askFrom: { commit: health.commit ?? null, capturedUtc: new Date().toISOString() }, askAnswer };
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
const prev = existsSync(out + "tangkap.json") ? JSON.parse(readFileSync(out + "tangkap.json", "utf8")) : {};
const ph = await phone();
const ra = await readerAndAsk();
await desktop();
writeFileSync(out + "tangkap.json", JSON.stringify({ base, commit: health.commit ?? null, capturedUtc: new Date().toISOString(), shareLink: ph.shared, overflow: ph.overflow, ...ra, shots }, null, 2) + "\n");
console.log("captured", shots.length, "commit", health.commit, "overflow", ph.overflow);
