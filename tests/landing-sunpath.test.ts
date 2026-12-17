// The sheet's one visual system (ADR 0055): the sun crosses the sheet part by part, and each part named in
// config/landing.json sunpath opens on its own path.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import landing from "../config/landing.json";
import { sunPlace } from "../src/landing/sunpath";

const root = join(__dirname, "..");
const sources = [
  ...readdirSync(join(root, "src/components/landing")).map((n) => join(root, "src/components/landing", n)),
  join(root, "src/app/page.tsx"),
].map((f) => readFileSync(f, "utf8"));
const all = sources.join("\n");

describe("the sun's path over the sheet", () => {
  const ids = ["a", "b", "c", "d", "e"];

  it("spaces the parts evenly between sunrise and sunset, never on the line itself", () => {
    const places = ids.map((id) => sunPlace(id, ids)!);
    expect(places.map((p) => p.across)).toEqual([1, 2, 3, 4, 5].map((i) => i / 6));
    for (const p of places) {
      expect(p.up).toBeGreaterThan(0);
      expect(p.up).toBeLessThanOrEqual(1);
    }
    // The middle part is at the top of the arc, and the path is the same going up as coming down.
    expect(places[2]!.up).toBeCloseTo(1, 10);
    expect(places[0]!.up).toBeCloseTo(places[4]!.up, 10);
    expect(places[1]!.up).toBeGreaterThan(places[0]!.up);
  });

  it("puts the sun on the curve the drawing traces (M0 10 Q50 -10 100 10 in a 100 by 10 box)", () => {
    for (const id of ids) {
      const { across, up } = sunPlace(id, ids)!;
      // A quadratic curve's point at t has x = 100t here, so t = across; y from the three control points.
      const t = across;
      const y = (1 - t) ** 2 * 10 + 2 * t * (1 - t) * -10 + t ** 2 * 10;
      expect(up).toBeCloseTo((10 - y) / 10, 10);
    }
  });

  it("gives no path to a part that is not listed, so it keeps its plain rule", () => {
    expect(sunPlace("nowhere", ids)).toBeNull();
  });

  it("lists every part once, each a part of the page that draws its path", () => {
    const listed = landing.sunpath.chapters;
    expect(new Set(listed).size).toBe(listed.length);
    for (const id of listed) {
      expect(all, id).toMatch(new RegExp(`className="chapter(?: [^"]*)?" id="${id}"`));
      expect(all, id).toContain(`<SunPath id="${id}" />`);
    }
  });

  it("draws the path in every part the page puts on the sheet", () => {
    const parts = [...all.matchAll(/className="chapter(?: [^"]*)?" id="([\w-]+)"/g)].map((m) => m[1]);
    expect(parts.length).toBeGreaterThan(0);
    expect([...parts].sort()).toEqual([...landing.sunpath.chapters].sort());
  });
});

describe("the sheet's stylesheet", () => {
  const css = readFileSync(join(root, "src/app/landing-sheet.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

  it("moves nothing and blurs nothing (WebKit crashes on animated blur)", () => {
    expect(css).not.toMatch(/animation|transition|filter/);
  });

  it("takes every colour from the brand tokens and the sheet's tints", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });
});
