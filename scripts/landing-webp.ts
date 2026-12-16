// Makes the WebP copies of the landing pictures (config/landing.json shots.*.webp, crops.webp): for every language and colour
// scheme, <name>-<width>.webp next to <name>.png, and data/landing-webp.json with the sha256 of each source PNG. Also cuts
// the quote slip of "How it works" step 1 (config/landing.json slip) from the picture "Try ours" sends.
//   npm run shots:webp        (scripts/readme-shots.ts runs it after taking new pictures)
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import landing from "../config/landing.json";

type Pattern = { file: string; dark: string };

/** Public paths of every landing PNG with the WebP widths made from it. */
export function landingPngs(config = landing): { png: string; widths: number[]; quality: number }[] {
  const { shots, crops } = config;
  const phones = [shots.phone, shots.quote, shots.home, shots.result].map((shot) => ({ shot: shot as Pattern, webp: shot.webp }));
  const parts = [crops.verdict, crops.checks, crops.year].map((shot) => ({ shot: shot as Pattern, webp: crops.webp }));
  return [...phones, ...parts].flatMap(({ shot, webp }) =>
    shots.locales.flatMap((locale) =>
      [shot.file, shot.dark].map((pattern) => ({ png: pattern.replace("{locale}", locale), widths: webp.widths, quality: webp.quality })),
    ),
  );
}

/** The public path of one WebP copy. */
export const webpPath = (png: string, width: number) => png.replace(/\.png$/, `-${width}.webp`);

export const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

export async function makeWebp(root: string): Promise<Record<string, string>> {
  const record: Record<string, string> = {};
  for (const { png, widths, quality } of landingPngs()) {
    const bytes = readFileSync(join(root, "public", png));
    record[png] = sha256(bytes);
    for (const width of widths) {
      const out = await sharp(bytes).resize({ width, withoutEnlargement: true }).webp({ quality, effort: 6 }).toBuffer();
      writeFileSync(join(root, "public", webpPath(png, width)), out);
    }
  }
  const { slip } = landing;
  const source = readFileSync(join(root, "public", slip.source));
  record[slip.source] = sha256(source);
  writeFileSync(join(root, "public", slip.file), await sharp(source).resize({ width: slip.width }).webp({ quality: slip.quality, effort: 6 }).toBuffer());
  const file = { _doc: "Written by scripts/landing-webp.ts; do not edit. The sha256 of each landing picture its WebP copies were made from.", sources: record };
  writeFileSync(join(root, "data", "landing-webp.json"), `${JSON.stringify(file, null, 2)}\n`);
  return record;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  makeWebp(root).then((r) => console.log(`made WebP copies of ${Object.keys(r).length} pictures`));
}
