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
  const night = result.checks.nightBattery.values as Record<string, number> & { hours: number; nightHours: number };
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

  it("the photo the film reads was read on the live site and gave sample A's answer", () => {
    expect(shots.readStatus).toMatch(/^Read \d+ lines from your quote\./);
    expect(shots.readVerdict).toBe(verdicts.dont_pay_yet);
    expect(film).toContain('src="assets/quote-photo.png"');
    expect(film).toContain('src="assets/p-read-full.png"');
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
