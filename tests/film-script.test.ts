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
