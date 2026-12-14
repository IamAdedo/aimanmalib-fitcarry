// The landing page's stylesheet stays loaded after a client-side move to /check (Next.js keeps route CSS), so a class
// name it shares with the check pages restyles them. That squeezed the step rail and added a gap above it whenever a
// visitor came from a landing sample button. Landing classes must not reuse a check-page class name.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const app = join(__dirname, "..", "src", "app");

function classes(file: string): Set<string> {
  const css = readFileSync(file, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/url\([^)]*\)/g, "");
  return new Set([...css.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1] as string));
}

describe("route stylesheets", () => {
  it("landing.css shares no class name with the check-page stylesheets", () => {
    const landing = classes(join(app, "landing.css"));
    const checkDir = join(app, "check");
    const shared: string[] = [];
    for (const f of readdirSync(checkDir).filter((n) => n.endsWith(".css"))) {
      for (const c of classes(join(checkDir, f))) if (landing.has(c)) shared.push(`${f}: .${c}`);
    }
    expect(shared).toEqual([]);
  });
});
