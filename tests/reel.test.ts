// The upright cut (video/reel.*) must say what the demo film says: tests/film-script.test.ts ties the film to the engine, and
// these tests tie the cut and its captions (docs/launch/reel.md) to the film, and the rendered file to its sources.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { build } from "../video/reel.mjs";
import video from "../data/video.json";

const read = (f: string) => readFileSync(join(__dirname, "..", f), "utf8");
const reel = JSON.parse(read("video/reel.json")) as {
  width: number; height: number; seconds: number; maxSeconds: number;
  voice: { id: string; start: number }[]; scenes: Record<string, number>; text: Record<string, string>;
};
const film = read("video/index.tmpl");
const script = (JSON.parse(read("video/skrip.json")) as { baris: { id: string; sari: string }[] }).baris;
const html = read("video/reel.html");
const numbers = (t: string) => t.replace(/https?:\/\/\S+/g, "").match(/\d[\d,]*(?:\.\d+)?/g) ?? [];

describe("upright cut of the demo film", () => {
  it("reel.html is what the sources build", () => {
    expect(build()).toBe(html);
  });

  it("shows only numbers the film shows, word for word", () => {
    const own = ["more", "name", "slogan", "url", "event", "tags"];
    for (const [key, text] of Object.entries(reel.text)) if (!own.includes(key)) expect(film, key).toContain(text);
  });

  it("captions carry every word of each voice line", () => {
    for (const { id } of reel.voice) {
      const shown = [...html.matchAll(new RegExp(`id="cap-${id}-\\d+"[^>]*><span>(.*?)</span>`, "g"))].map((m) => m[1]).join(" ");
      if (id !== "tutup") expect(shown, id).toBe(script.find((b) => b.id === id)!.sari);
    }
  });

  it("voice lines do not overlap and each stays inside its scene", () => {
    const ends = [...Object.values(reel.scenes).slice(1), reel.seconds];
    const audio = [...html.matchAll(/<audio id="vo-(\w+)"[^>]*data-start="([\d.]+)" data-duration="([\d.]+)"/g)];
    expect(audio.map((a) => a[1])).toEqual(Object.keys(reel.scenes));
    audio.forEach((a, i) => {
      expect(Number(a[2])).toBeGreaterThanOrEqual(reel.scenes[a[1]!]!);
      expect(Number(a[2]) + Number(a[3])).toBeLessThanOrEqual(ends[i]!);
    });
  });

  it("the rendered file is upright, within the limit, and made from these sources and the film's takes", () => {
    const made = JSON.parse(read("video/REEL.json")) as { seconds: number; width: number; height: number; html: string; voice: { id: string; sha256: string }[] };
    const takes = (JSON.parse(read("video/JANA.json")) as { suara: { baris: { id: string; sha256: string }[] } }).suara.baris;
    expect([made.width, made.height]).toEqual([reel.width, reel.height]);
    expect(made.width / made.height).toBeCloseTo(9 / 16, 5);
    expect(reel.maxSeconds).toBeLessThanOrEqual(60);
    expect(made.seconds).toBeLessThanOrEqual(reel.maxSeconds);
    expect(made.html).toBe(createHash("sha256").update(html).digest("hex"));
    for (const v of made.voice) expect(v.sha256, v.id).toBe(takes.find((t) => t.id === v.id)?.sha256);
  });

  it("the post captions use the film's numbers and the one X post", () => {
    const doc = read("docs/launch/reel.md");
    const posts = [...doc.matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1]!);
    expect(posts).toHaveLength(3);
    const said = new Set(numbers(script.map((b) => b.sari).join(" ")));
    for (const p of posts) {
      for (const n of numbers(p)) expect(said, n).toContain(n);
      expect(p).toContain("fitcarry.sasateguh.com");
      for (const [url] of p.matchAll(/https:\/\/x\.com\/\S+/g)) expect(url).toBe(video.xPost);
    }
    expect(posts[0]).toContain("#zurahack");
  });
});
