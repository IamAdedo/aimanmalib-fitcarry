import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import site from "../config/site.json";
import brand from "../config/brand.json";
import en from "../messages/en.json";
import manifest from "../src/app/manifest";
import { icoFrom, squareMark } from "../scripts/app-icons";

/** Width and height from a PNG's IHDR chunk. */
function pngSize(png: Buffer): [number, number] {
  expect(png.subarray(1, 4).toString("latin1")).toBe("PNG");
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

/** The images an .ico file lists: size from the directory entry, and the PNG it points at. */
function icoImages(ico: Buffer): { size: number; png: Buffer }[] {
  expect(ico.readUInt16LE(0)).toBe(0);
  expect(ico.readUInt16LE(2)).toBe(1);
  return Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
    const at = 6 + 16 * i;
    const size = ico.readUInt8(at) || 256;
    return { size, png: ico.subarray(ico.readUInt32LE(at + 12), ico.readUInt32LE(at + 12) + ico.readUInt32LE(at + 8)) };
  });
}

describe("app icons (ADR 0061)", () => {
  it("writes an .ico whose entries point at their own PNGs", () => {
    const a = Buffer.from("\x89PNG-a");
    const b = Buffer.from("\x89PNG-bb");
    const ico = icoFrom([{ size: 16, png: a }, { size: 256, png: b }]);
    const images = icoImages(ico);
    expect(images.map((i) => i.size)).toEqual([16, 256]);
    expect(images[0]!.png.equals(a)).toBe(true);
    expect(images[1]!.png.equals(b)).toBe(true);
  });

  it("squares only the mark's background for the iOS icon", () => {
    const svg = readFileSync("src/app/icon.svg", "utf8");
    expect(svg).toMatch(/<rect[^>]* rx="/);
    expect(squareMark(svg)).not.toMatch(/<rect[^>]* rx="/);
    expect(squareMark(svg).replace(/\s/g, "").length).toBeLessThan(svg.replace(/\s/g, "").length);
  });

  it("ships the favicon at the sizes config/site.json names", () => {
    const images = icoImages(readFileSync("src/app/favicon.ico"));
    expect(images.map((i) => i.size)).toEqual(site.app.icons.favicon);
    for (const image of images) expect(pngSize(image.png)).toEqual([image.size, image.size]);
  });

  it("ships the iOS icon at its size, also at the path iOS asks for by itself", () => {
    const apple = readFileSync("src/app/apple-icon.png");
    expect(pngSize(apple)).toEqual([site.app.icons.apple, site.app.icons.apple]);
    expect(readFileSync("public/apple-touch-icon.png").equals(apple)).toBe(true);
  });

  it("lists in the manifest every icon it ships, with the name, colours and start from config and messages", () => {
    const m = manifest();
    expect(m.name).toBe(en.meta.title);
    expect(m.short_name).toBe(en.brand.name);
    expect(m.description).toBe(en.meta.description);
    expect(m.start_url).toBe(site.app.startUrl);
    expect(m.display).toBe(site.app.display);
    expect(m.theme_color).toBe(brand.color.night);
    expect(m.icons?.map((i) => i.sizes)).toEqual(site.app.icons.manifest.map((s) => `${s}x${s}`));
    for (const icon of m.icons ?? []) {
      const size = Number(icon.sizes?.split("x")[0]);
      expect(pngSize(readFileSync(`public${icon.src}`))).toEqual([size, size]);
    }
  });
});
