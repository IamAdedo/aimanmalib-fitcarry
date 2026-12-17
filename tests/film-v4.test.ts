// The v4 cut of the demo film adds a Compare scene with the real pair from one installer (ADR 0059) and closes the gaps between
// voice lines. These tests rerun the engine on that pair and fail when the scene, the voice line or the live capture stops saying
// what the product answers, or when a gap between two voice lines grows past what the film is checked on.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import { compareSides, compareStart } from "@/check/compare";
import { loadCatalog } from "@/check/load-catalog";
import { CARDS, worst } from "@/check/present";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const film = read("video/index.tmpl");
const script = (JSON.parse(read("video/skrip.json")) as { baris: { id: string; sari: string; baca?: string }[] }).baris;
const timing = JSON.parse(read("video/filem.json")) as { tempoh: number; suara: { id: string; mula: number }[] };
const made = JSON.parse(read("video/JANA.json")) as { ukur: { tempoh_audio: number } };
const v4 = JSON.parse(read("video/assets/tangkap-v4.json")) as { comparePair: string; compareVerdicts: string[]; pageErrors: string[] };
const line = (id: string) => script.find((b) => b.id === id)!;
const naira = (n: number) => `₦${n.toLocaleString("en-US")}`;

describe("demo film v4: two real packages from one installer", () => {
  const catalog = loadCatalog();
  const sides = compareSides(compareStart(v4.comparePair, catalog)!, catalog)!;
  const [small, big] = sides as [NonNullable<typeof sides>[number], NonNullable<typeof sides>[number]];
  const night = big.result.checks.nightBattery.values as { usableKwh: number; nightKwh: number };

  it("the live Compare page showed the verdicts the engine gives, with no page errors", () => {
    expect(v4.compareVerdicts).toEqual([en.verdict[small.result.verdict], en.verdict[big.result.verdict]]);
    expect(v4.pageErrors).toEqual([]);
    expect(film).toContain(`compare=${v4.comparePair}`);
    expect(film).toContain('src="assets/d-compare-full.png"');
  });

  it("the chips show each package's total and verdict, and the bigger battery against the night", () => {
    expect(film).toContain(`<b>${naira(small.total!)}</b><span>${en.verdict[small.result.verdict]}</span>`);
    expect(film).toContain(`<b>${naira(big.total!)}</b><span>${en.verdict[big.result.verdict]}</span>`);
    expect(film).toContain(`<b>${night.usableKwh.toFixed(1)} kWh</b><span>usable in the bigger battery; the night needs ${night.nightKwh.toFixed(1)}</span>`);
  });

  it("the voice says each verdict, and says the battery lasts the night only while that card passes", () => {
    const said = line("banding").sari.toLowerCase();
    expect(said).toContain(`the smaller one: ${en.verdict[small.result.verdict].toLowerCase()}`);
    expect(said).toContain(`the bigger one: ${en.verdict[big.result.verdict].toLowerCase()}`);
    const card = worst(CARDS.nightBattery.map((c) => big.result.checks[c].status));
    expect(said.includes("battery lasts the night")).toBe(card === "pass");
    expect(said).not.toMatch(/panels pass|passes on battery and panels/);
  });
});

describe("demo film v4: order and gaps", () => {
  const spoken = ["buka", "isi", "jawab", "baiki", "sebenar", "banding", "tanya", "angka", "kongsi", "bahasa", "seterusnya", "tutup"];

  it("voice lines run in story order and each starts inside its own scene", () => {
    expect(timing.suara.map((s) => s.id)).toEqual(spoken);
    const scene = (id: string) => {
      const m = film.match(new RegExp(`id="s-${id === "seterusnya" ? "next" : id}" class="clip scene[^"]*" data-start="([\\d.]+)" data-duration="([\\d.]+)"`))!;
      return [Number(m[1]), Number(m[1]) + Number(m[2])];
    };
    for (const s of timing.suara) {
      const [from, to] = scene(s.id);
      expect(s.mula, s.id).toBeGreaterThanOrEqual(from!);
      expect(s.mula, s.id).toBeLessThan(to!);
    }
  });

  it("the film is at most 115 s and its audio runs the whole length", () => {
    expect(timing.tempoh).toBeLessThanOrEqual(115);
    expect(Math.abs(made.ukur.tempoh_audio - timing.tempoh)).toBeLessThan(0.1);
  });
});
