// Make the photo "No quote to hand? Try ours" sends to the quote reader, and its small picture (config/check.json tryOurs):
// the top share of the made-up quote photo (the bottom is empty paper), saved as a JPEG and a WebP under public/.
// Run by hand after the source photo or the settings change (tests/try-ours.test.ts checks the sizes):
//   npx tsx --tsconfig tsconfig.json scripts/make-try-photo.ts
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import checkConfig from "@config/check.json";

const root = join(__dirname, "..");
const o = checkConfig.tryOurs;
const source = join(root, o.source);

async function main() {
  const { width, height } = await sharp(source).metadata();
  if (!width || !height) throw new Error(`cannot read ${o.source}`);
  const top = sharp(source).extract({ left: 0, top: 0, width, height: Math.round(height * o.cropTop) });
  const photo = await top.clone().resize({ width: o.photoWidth }).jpeg({ quality: o.photoQuality, mozjpeg: true }).toBuffer();
  const thumb = await top.clone().resize({ width: o.thumbWidth }).webp({ quality: 80 }).toBuffer();
  for (const [path, bytes] of [[o.photo, photo], [o.thumb, thumb]] as const) {
    if (bytes.length > o.maxBytes) throw new Error(`${path} is ${bytes.length} bytes, over ${o.maxBytes}`);
    writeFileSync(join(root, "public", path), bytes);
    console.log(`${path}: ${bytes.length} bytes`);
  }
}

void main();
