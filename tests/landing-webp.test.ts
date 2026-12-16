// The landing pictures' WebP copies (ADR 0045): every copy exists at its width and was made from the PNG now in public/.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { landingPngs, sha256, webpPath } from "../scripts/landing-webp";
import { shotWebp } from "@/landing/view";

const root = join(__dirname, "..");
const record = JSON.parse(readFileSync(join(root, "data", "landing-webp.json"), "utf8")) as { sources: Record<string, string> };

describe("landing WebP copies", () => {
  const pngs = landingPngs();

  it("were made from the PNGs now in public/ (run npm run shots:webp after new pictures)", () => {
    expect(pngs.length).toBeGreaterThan(0);
    for (const { png } of pngs) expect(record.sources[png], png).toBe(sha256(readFileSync(join(root, "public", png))));
  });

  it("exist at every width in config/landing.json, as WebP no wider than asked", async () => {
    for (const { png, widths } of pngs) {
      for (const width of widths) {
        const file = join(root, "public", webpPath(png, width));
        expect(existsSync(file), file).toBe(true);
        const meta = await sharp(readFileSync(file)).metadata();
        expect(meta.format).toBe("webp");
        expect(meta.width).toBeLessThanOrEqual(width);
      }
    }
  }, 30_000);

  it("are offered to the page as a srcset of those files with sizes", () => {
    const { srcSet, sizes } = shotWebp("phone", "en");
    expect(sizes.length).toBeGreaterThan(0);
    for (const entry of srcSet.split(", ")) {
      const [path, w] = entry.split(" ");
      expect(w).toMatch(/^\d+w$/);
      expect(existsSync(join(root, "public", path!)), path).toBe(true);
    }
  });
});
