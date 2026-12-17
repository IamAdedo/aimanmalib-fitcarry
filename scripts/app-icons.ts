// Makes the app icons from the brand mark in src/app/icon.svg (ADR 0061): src/app/apple-icon.png (180 px, square edge to
// edge, as iOS rounds it itself; also public/apple-touch-icon.png), src/app/favicon.ico (16, 32 and 48 px) and public/icons/icon-<size>.png for the web app
// manifest (src/app/manifest.ts). Run again when the mark changes:  npm run icons
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { appIcons } from "../src/config/icons";

/** An .ico file holding PNG images, one directory entry each (the format browsers have read since Windows Vista). */
export function icoFrom(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((image) => image.png)]);
}

/** The mark without its rounded corners, for icons the system masks itself. */
export function squareMark(svg: string): string {
  return svg.replace(/(<rect[^>]*?)\s+rx="[^"]*"/, "$1");
}

async function png(svg: string, size: number): Promise<Buffer> {
  return sharp(Buffer.from(svg), { density: 72 * Math.ceil(size / 48) }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
}

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const mark = readFileSync(join(root, "src/app/icon.svg"), "utf8");
  const apple = await png(squareMark(mark), appIcons.apple);
  writeFileSync(join(root, "src/app/apple-icon.png"), apple);
  // The same picture at the path iOS asks for on its own when a page names none (Add to Home Screen from a bookmark).
  writeFileSync(join(root, "public/apple-touch-icon.png"), apple);
  const ico = await Promise.all(appIcons.favicon.map(async (size) => ({ size, png: await png(mark, size) })));
  writeFileSync(join(root, "src/app/favicon.ico"), icoFrom(ico));
  for (const size of appIcons.manifest) writeFileSync(join(root, `public/icons/icon-${size}.png`), await png(mark, size));
  console.log(`icons: apple ${appIcons.apple}, favicon ${appIcons.favicon.join("/")}, manifest ${appIcons.manifest.join("/")}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) void main();
