// The first lines of each README carry the demo video link and its length (a judge reads the top of the README first).
// The link and length live in data/video.json; this test fails when a README names a different link or length, or moves
// the line below line 25.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import video from "../data/video.json";

const root = process.cwd();
const head = (file: string) => readFileSync(join(root, file), "utf8").split("\n").slice(0, 25).join("\n");
const length = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`);

describe("README head links the demo video", () => {
  it("records a link and a length", () => {
    expect(video.url).toMatch(/^https:\/\//);
    expect(Number.isInteger(video.seconds) && video.seconds > 0 && video.seconds <= 120).toBe(true);
  });

  it.each([
    ["README.md", "Demo video"],
    ["README.ms.md", "Video demo"],
  ])("%s names the video link and its length in the first 25 lines", (file, label) => {
    expect(head(file)).toContain(`<a href="${video.url}">▶︎ ${label} (${length(video.seconds)})</a>`);
  });

  it.each(["README.md", "README.ms.md"])("%s mentions the X post without a made-up link", (file) => {
    expect(head(file)).toMatch(/X post|Pos X/);
    expect(head(file)).not.toMatch(/https:\/\/(x|twitter)\.com\//);
  });
});
