// Draws the golden quotes into eval/extract/docs/ (PNG, PDF, phone-photo JPEG, chat text). The files are committed so the
// eval reads exactly the same bytes every run (ADR 0027). Run after changing a source or layout.json:
//   npm run eval:render
// It also writes the manifest that ties each document to its inputs (ADR 0028).
// Needs the Playwright browsers already on the machine (Chromium); it downloads nothing.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";
import { docFileName, extractEval, loadSources, resolveCases, type DrawnSource, type GoldenCase, type PhotoRender } from "./golden";
import { buildManifest, manifestPath } from "./manifest";
import { handwrittenHtml, invoiceHtml, whatsappText } from "./templates";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const outDir = join(root, extractEval.docsDir);

function htmlOf(src: DrawnSource): string {
  return src.render.template === "handwritten" ? handwrittenHtml(root, src) : invoiceHtml(root, src);
}

async function drawPng(page: Page, src: DrawnSource): Promise<Buffer> {
  await page.setContent(htmlOf(src), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({ fullPage: true, type: "png" });
}

/** A phone photo of the base document: dimmed, tilted on a grey table, softened, grainy, saved at low JPEG quality. */
async function photoOf(png: Buffer, p: PhotoRender): Promise<Buffer> {
  const tilted = await sharp(png)
    .linear(p.darken, 0)
    .rotate(p.rotateDeg, { background: "#6b6660" })
    .blur(p.blurSigma)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { data, info } = tilted;
  // Deterministic grain (same bytes every run): a small linear congruential generator, not Math.random.
  let seed = 1;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const v = (data[i] ?? 0) + ((seed / 0x7fffffff) * 2 - 1) * p.noise;
    data[i] = Math.max(0, Math.min(255, Math.round(v)));
  }
  return sharp(data, { raw: info }).jpeg({ quality: p.jpegQuality }).toBuffer();
}

async function draw(page: Page, c: GoldenCase, drawnPng: Map<string, Buffer>): Promise<Buffer> {
  const r = c.source.render;
  if (r.format === "photo") {
    const base = drawnPng.get(c.drawn.id) ?? (await drawPng(page, c.drawn));
    return photoOf(base, r);
  }
  if (r.format === "text") return Buffer.from(whatsappText(c.drawn) + "\n", "utf8");
  if (r.format === "pdf") {
    await page.setContent(htmlOf(c.drawn), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    return page.pdf({ format: extractEval.page.pdfFormat, printBackground: true });
  }
  const png = await drawPng(page, c.drawn);
  drawnPng.set(c.id, png);
  return png;
}

async function main() {
  const cases = resolveCases(loadSources(root));
  // Photo variants last, so their base PNG is drawn first and reused.
  cases.sort((a, b) => Number(a.source.render.format === "photo") - Number(b.source.render.format === "photo"));
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: extractEval.page.widthPx, height: 1200 }, deviceScaleFactor: extractEval.page.deviceScaleFactor });
  const drawnPng = new Map<string, Buffer>();
  for (const c of cases) {
    const bytes = await draw(page, c, drawnPng);
    const file = join(outDir, docFileName(c));
    writeFileSync(file, bytes);
    console.log(`${docFileName(c)}  ${(readFileSync(file).length / 1024).toFixed(0)} KB`);
  }
  await browser.close();
  writeFileSync(manifestPath(root), JSON.stringify(buildManifest(root, cases), null, 2) + "\n");
  console.log(`manifest  ${cases.length} documents`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
