// The README "Screenshots" section shows the four phone pictures that scripts/readme-flow-shots.ts takes from the live
// site (config/screenshots.json "flow"). Both READMEs must show every one, and each file must exist and stay small enough
// for the GitHub page to load quickly on a phone.
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import shots from "@config/screenshots.json";

const root = process.cwd();
const files = Object.values(shots.flow.files).map((f) => `${shots.flow.dir}/${f}`);
const maxBytes = 400 * 1024;

describe("README flow screenshots", () => {
  it.each(files)("%s exists and is under 400 KB", (file) => {
    const size = statSync(join(root, file)).size;
    expect(size).toBeGreaterThan(10 * 1024);
    expect(size).toBeLessThan(maxBytes);
  });

  it.each(["README.md", "README.ms.md"])("%s shows all four, in flow order", (readme) => {
    const text = readFileSync(join(root, readme), "utf8");
    const at = files.map((f) => text.indexOf(`src="${f}"`));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});
