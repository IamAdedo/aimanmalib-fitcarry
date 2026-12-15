// The first lines of each README carry the demo video link with its length and the link to the X post (a judge reads the
// top of the README first). Both live in data/video.json; this test fails when a README names a different link or length,
// links a different post, or moves the line below line 25.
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

  it.each([
    ["README.md", "X post"],
    ["README.ms.md", "Pos X"],
  ])("%s links the one X post and no other", (file, label) => {
    expect(video.xPost).toMatch(/^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/);
    expect(head(file)).toContain(`<a href="${video.xPost}">${label}</a>`);
    const posts = head(file).match(/https:\/\/(x|twitter)\.com\/[^"\s)]+/g) ?? [];
    expect(posts).toEqual([video.xPost]);
  });
});
