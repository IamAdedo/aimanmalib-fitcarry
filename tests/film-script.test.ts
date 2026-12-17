// The demo film (video/) says numbers out loud and shows them on screen. These tests rerun the engine on sample A, the
// quote the film checks, and fail when a spoken or shown number no longer matches the product.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadCatalog } from "@/check/load-catalog";
import { toEngineInput } from "@/check/draft";
import { sampleDraft } from "@/check/samples";
import { runCheck } from "@/engine";

const root = join(__dirname, "..");
const script = JSON.parse(readFileSync(join(root, "video/skrip.json"), "utf8")) as { baris: { id: string; sari: string }[] };
const film = readFileSync(join(root, "video/index.tmpl"), "utf8");
const line = (id: string) => script.baris.find((b) => b.id === id)?.sari ?? "";
const one = (n: number) => n.toFixed(1);
const naira = (n: number) => Math.round(n).toLocaleString("en-US");

describe("demo film numbers match the engine", () => {
  const catalog = loadCatalog();
  const sample = catalog.samples.find((s) => s.id === "a")!;
  const result = runCheck(toEngineInput(sampleDraft(sample), catalog));
  const night = result.checks.nightBattery.values as Record<string, number> & { hours: number; nightHours: number; usableKwh: number; nightKwh: number };
  const pv = result.checks.panelsWorstMonth.values as Record<string, number> & { pvKwh: number; needKwh: number; worstMonth: number };

  it("opens on sample A's total and verdict", () => {
    expect(result.verdict).toBe("dont_pay_yet");
    expect(film).toContain(`₦${naira(sample.quoteTotal ?? 0)}`);
    expect(line("buka")).toContain(`₦${(sample.quoteTotal! / 1e6).toFixed(1)} million`);
    expect(line("jawab")).toContain("don't pay yet");
  });

  it("speaks and shows the night battery and July panel numbers", () => {
    expect(pv.worstMonth).toBe(7);
    expect(line("jawab")).toContain(`about ${Math.round(night.hours)} of the ${night.nightHours} night hours`);
    expect(line("jawab")).toContain(`make ${one(pv.pvKwh)} kWh a day. The house needs ${one(pv.needKwh)}.`);
    expect(film).toContain(`${one(night.hours)} of ${night.nightHours} h`);
    expect(film).toContain(`<b>${one(pv.pvKwh)} kWh</b>`);
    expect(film).toContain(`<b>${one(pv.needKwh)} kWh</b>`);
  });

  it("shows the fix the engine suggests", () => {
    const same = result.fix.battery!.sameType!;
    const li = result.fix.battery!.lifepo4!;
    const panels = result.fix.panels!;
    expect(film).toContain(`${same.unitsTotal} batteries, ${same.unitsAdd} more than quoted`);
    expect(film).toContain(`about ₦${naira(same.addedCost!)} more`);
    expect(film).toContain(`${li.unitsTotal} × ${li.volts} V ${li.ah} Ah lithium`);
    expect(film).toContain(`${panels.total} panels of`);
    expect(film).toContain(`${panels.add} more<small>about ₦${naira(panels.addedCost!)} more`);
  });

  it("writes the night battery sum as one line with the engine's numbers, and the sum holds", () => {
    const two = (n: number) => n.toFixed(2);
    expect(film).toContain(`<span>${two(night.usableKwh)} kWh</span> ÷ <span>${two(night.nightKwh)} kWh</span> × <span>${night.nightHours} h</span> = <b>${one(night.hours)} h</b>`);
    expect(one((night.usableKwh / night.nightKwh) * night.nightHours)).toBe(one(night.hours));
  });

  it("counts places and golden cases from the repo", () => {
    const golden = readdirSync(join(root, "tests/golden")).filter((f) => f.endsWith(".json")).length;
    expect(film).toContain(`<b>${catalog.cities.length}</b><span>places with NASA POWER sunlight data`);
    expect(film).toContain(`<b>${golden}</b><span>test cases the engine must pass`);
    expect(line("angka")).toContain(`the ${catalog.cities.length - 1} state capitals and Abuja`);
  });
});

describe("demo film scenes added for the final cut match the live captures and the README", () => {
  const shots = JSON.parse(readFileSync(join(root, "video/assets/tangkap.json"), "utf8")) as {
    readStatus?: string; readVerdict?: string; askAnswer?: string | null; askFrom?: { commit: string | null } | null;
  };
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const verdicts = JSON.parse(readFileSync(join(root, "messages/en.json"), "utf8")).verdict as { dont_pay_yet: string; check_before_you_pay: string };

  it("the photo the film reads is the one Try ours sends, read on the live site, and the count shown is the count read", () => {
    const v4 = JSON.parse(readFileSync(join(root, "video/assets/tangkap-v4.json"), "utf8")) as { tryStatus: string; tryLive: boolean; tryLinesShown: number };
    const tryOurs = (JSON.parse(readFileSync(join(root, "config/check.json"), "utf8")) as { tryOurs: { source: string } }).tryOurs;
    const lines = Number(v4.tryStatus.match(/^Read (\d+) lines from our made-up quote\./)![1]);
    expect(v4.tryLive).toBe(true);
    expect(v4.tryLinesShown).toBe(lines);
    expect(tryOurs.source).toBe("eval/extract/docs/a-photo.jpg");
    expect(film).toContain(`Read ${lines} lines from the photo`);
    for (const img of ["try-photo.jpg", "p-try-read.png", "p-try-lines.png"]) expect(film).toContain(`src="assets/${img}"`);
    expect(shots.readVerdict).toBe(verdicts.dont_pay_yet);
  });

  it("the Ask scene shows an answer the live site gave, and says what that answer says", () => {
    expect(shots.askFrom?.commit).toBeTruthy();
    expect(shots.askAnswer ?? "").toContain(`still ${verdicts.dont_pay_yet.toLowerCase()}`);
    expect(line("tanya")).toContain("What if I add a 1 HP AC?");
    expect(line("tanya")).toContain(`still ${verdicts.dont_pay_yet.toLowerCase()}`);
    expect(film).toContain("What if I add a 1 HP AC?");
  });

  it("the five real quotes in the film are the README rows, with the same answers", () => {
    const start = readme.indexOf("## Tried on real quotes");
    const rows = readme.slice(start, readme.indexOf("\n## ", start + 3)).split("\n").filter((r) => r.startsWith("| ["));
    expect(rows).toHaveLength(5);
    const shown = [...film.matchAll(/<div class="q" id="seb-q\d"><span>([^<]+)<\/span><b[^>]*>([^<]+)<\/b>/g)];
    expect(shown).toHaveLength(rows.length);
    const count = (answer: string) => rows.filter((r) => r.split("|")[3]!.trim() === answer).length;
    rows.forEach((r, i) => {
      const cells = r.split("|").map((c) => c.trim());
      const source = cells[1]!.match(/^\[([^\]]+)\]/)![1]!;
      const total = cells[2]!.match(/₦[\d,]+/)![0];
      expect(shown[i]![1]).toContain(source);
      expect(shown[i]![1]).toContain(total);
      expect(shown[i]![2]).toBe(cells[3]);
    });
    const words = ["Zero", "One", "Two", "Three", "Four", "Five"];
    expect(line("sebenar")).toContain(`${words[count(verdicts.dont_pay_yet)]} came out ${verdicts.dont_pay_yet.toLowerCase()}`);
    expect(line("sebenar")).toContain(`${words[count(verdicts.check_before_you_pay)]!.toLowerCase()} ${verdicts.check_before_you_pay.toLowerCase()}`);
  });
});

describe("demo film v3: words the voice says, the What's next scene and the length", () => {
  const raw = JSON.parse(readFileSync(join(root, "video/skrip.json"), "utf8")) as { baris: { id: string; sari: string; baca?: string }[] };
  const timing = JSON.parse(readFileSync(join(root, "video/filem.json"), "utf8")) as {
    tempoh: number; suara: { id: string; mula: number }[];
    peta: { lonMin: number; lonMax: number; latMin: number; latMax: number; pxPerDegree: number; pins: string[] };
  };
  const { cities } = JSON.parse(readFileSync(join(root, "data/cities.json"), "utf8")) as { cities: { id: string; name: string; lat: number; lon: number }[] };
  const description = readFileSync(join(root, "docs/launch/description.md"), "utf8");

  it("the voice is heard saying the caption's words for the quotation and the name, take by take", () => {
    const heard = JSON.parse(readFileSync(join(root, "video/dengar.json"), "utf8")) as { model: string; lines: { id: string; sha256: string; heard: string }[] };
    const takes = JSON.parse(readFileSync(join(root, "video/JANA.json"), "utf8")).suara.baris as { id: string; sha256: string }[];
    expect(heard.model).toContain("large-v3");
    const words = (t: string) => t.toLowerCase().match(/\b(quotes?|quotations?|fitcarry|fit carry)\b/g)?.map((w) => w.replace(" ", "")) ?? [];
    for (const b of raw.baris) {
      const h = heard.lines.find((l) => l.id === b.id);
      expect(h, b.id).toBeDefined();
      expect(h!.sha256, b.id).toBe(takes.find((t) => t.id === b.id)?.sha256);
      expect(words(h!.heard), b.id).toEqual(words(b.sari));
      expect(h!.heard, b.id).not.toMatch(/\b(coat|code|quad)\b|feed carry/i);
    }
  });

  it("no voice line reads out quote or quotes: the voice says quotation, or the respelling where the caption keeps quote", () => {
    const said = raw.baris.filter((b) => /\bquotes?\b/i.test(b.baca ?? b.sari)).map((b) => b.id);
    expect(said).toEqual([]);
  });

  it("Whisper large-v3 run over the rendered film hears no coat and at least seven quote words, for this exact file", () => {
    const w = JSON.parse(readFileSync(join(root, "video/whisper.json"), "utf8")) as {
      model: string; fail: string; sha256_mp4: string; coat: number; quote: number; heard: string;
    };
    const made = JSON.parse(readFileSync(join(root, "video/JANA.json"), "utf8")) as { mp4: string; sha256_mp4: string };
    const heardFilm = (JSON.parse(readFileSync(join(root, "video/dengar.json"), "utf8")) as { lines: { sha256: string; heard: string }[] })
      .lines.find((l) => l.sha256 === made.sha256_mp4);
    expect(w.model).toContain("large-v3");
    expect([w.fail, w.sha256_mp4]).toEqual([made.mp4, made.sha256_mp4]);
    expect(w.heard).toBe(heardFilm?.heard);
    expect(w.coat).toBe(w.heard.match(/\bcoats?\b/gi)?.length ?? 0);
    expect(w.quote).toBe(w.heard.match(/\bquot(?:e|es|ation|ations)\b/gi)?.length ?? 0);
    expect(w.coat).toBe(0);
    expect(w.quote).toBeGreaterThanOrEqual(7);
  });

  it("the What's next line says what the write-up says is next, and each language has a messages file", () => {
    const next = line("seterusnya");
    const plan = description.slice(description.indexOf("What's next"));
    expect(plan).toContain("installers in Lagos and Abuja");
    expect(next).toContain("installers in Lagos and Abuja");
    for (const lang of ["Pidgin", "Hausa", "Yoruba", "Igbo"]) {
      expect(next).toContain(lang);
      expect(plan).toContain(lang);
    }
    for (const code of ["pcm", "ha", "yo", "ig"]) expect(readdirSync(join(root, "messages"))).toContain(`${code}.json`);
  });

  it("the dot map holds one dot per place, placed by latitude and longitude, with the pins named", () => {
    const circles = [...film.matchAll(/<circle class="(dot|pin)" data-id="([a-z-]+)" cx="(\d+)" cy="(\d+)"/g)];
    expect(circles).toHaveLength(cities.length);
    const p = timing.peta;
    for (const [, kind, id, cx, cy] of circles) {
      const c = cities.find((x) => x.id === id)!;
      expect(Number(cx)).toBe(Math.round((c.lon - p.lonMin) * p.pxPerDegree));
      expect(Number(cy)).toBe(Math.round((p.latMax - c.lat) * p.pxPerDegree));
      expect(kind).toBe(p.pins.includes(id!) ? "pin" : "dot");
      if (kind === "pin") expect(film).toContain(`>${c.name}</text>`);
    }
  });

  it("the film is at most 115 s, every voice line starts inside it, and the real quote rows land within a second", () => {
    expect(timing.tempoh).toBeLessThanOrEqual(115);
    expect(raw.baris.map((b) => b.id).sort()).toEqual(timing.suara.map((s) => s.id).sort());
    for (const s of timing.suara) expect(s.mula).toBeLessThan(timing.tempoh - 2);
    const sceneStart = Number(film.match(/id="s-sebenar"[^>]*data-start="([\d.]+)"/)![1]);
    const [, first, step] = film.match(/"#seb-q4"\].forEach[^\n]*\}, ([\d.]+) \+ i \* ([\d.]+)\)\);/)!.map(Number);
    expect(first! + 4 * step! - sceneStart).toBeLessThanOrEqual(1);
    const ends = [...film.matchAll(/class="clip scene[^"]*" data-start="([\d.]+)" data-duration="([\d.]+)"/g)].map((m) => Number(m[1]) + Number(m[2]));
    expect(Math.max(...ends)).toBeCloseTo(timing.tempoh, 5);
  });
});
