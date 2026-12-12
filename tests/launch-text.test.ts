// The submission texts in docs/launch/ quote numbers from the product. These tests rerun the engine on the sample
// quote the write-up describes and fail when a quoted number no longer matches, and they hold the form limits.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadCatalog } from "@/check/load-catalog";
import { toEngineInput } from "@/check/draft";
import { sampleDraft } from "@/check/samples";
import { runCheck } from "@/engine";

const root = join(__dirname, "..");
const launch = (name: string) => readFileSync(join(root, "docs/launch", name), "utf8");
const naira = (n: number) => Math.round(n).toLocaleString("en-US");
const one = (n: number) => n.toFixed(1);

/** Body of a `## Heading` section, without a surrounding code fence. */
function section(text: string, heading: string): string {
  const start = text.indexOf(`${heading}\n`);
  expect(start, heading).toBeGreaterThanOrEqual(0);
  const body = text.slice(start + heading.length + 1).split(/\n## /)[0] ?? "";
  return body.replace(/^\s*```\w*\n/, "").replace(/\n```\s*$/, "").trim();
}

describe("write-up example matches the engine", () => {
  const catalog = loadCatalog();
  const sample = catalog.samples.find((s) => s.id === "a")!;
  const result = runCheck(toEngineInput(sampleDraft(sample), catalog));
  const text = launch("description.md");
  const example = text.split("Example on the live site")[1]?.split("\n\n")[0] ?? "";

  it("describes sample A with its verdict and total", () => {
    expect(result.verdict).toBe("dont_pay_yet");
    expect(example).toContain("Answer: Don't pay yet.");
    expect(example).toContain(`₦${naira(sample.quoteTotal ?? 0)}`);
  });

  it("quotes the night battery and worst-month panel numbers", () => {
    const night = result.checks.nightBattery.values as Record<string, number> & { usableKwh: number; hours: number; nightHours: number };
    const pv = result.checks.panelsWorstMonth.values as Record<string, number> & { pvKwh: number; needKwh: number; worstMonth: number };
    expect(example).toContain(`${one(night.usableKwh)} kWh usable`);
    expect(example).toContain(`about ${one(night.hours)} of ${night.nightHours} night hours`);
    expect(example).toContain(`${one(pv.pvKwh)} kWh a day in July against ${one(pv.needKwh)} kWh needed`);
    expect(pv.worstMonth).toBe(7);
  });

  it("quotes the fix the engine suggests", () => {
    const same = result.fix.battery!.sameType!;
    const li = result.fix.battery!.lifepo4!;
    const panels = result.fix.panels!;
    expect(example).toContain(`${same.unitsTotal} of the same batteries (${same.unitsAdd} more, about ₦${naira(same.addedCost!)})`);
    expect(example).toContain(`${li.unitsTotal} lithium ${li.volts} V ${li.ah} Ah batteries`);
    expect(example).toContain(`${panels.total} panels (${panels.add} more, about ₦${naira(panels.addedCost!)})`);
  });

  it("counts golden cases and places from the repo", () => {
    expect(text).toContain(`tested on ${readdirSync(join(root, "tests/golden")).filter((f) => f.endsWith(".json")).length} golden cases`);
    expect(catalog.cities.length).toBe(37);
    expect(text).toContain("all 36 state capitals and Abuja");
  });
});

describe("submission form limits", () => {
  it("keeps the name, tagline and write-up inside the form limits", () => {
    const tag = launch("tagline.md");
    expect(section(tag, "## Name").length).toBeLessThanOrEqual(60);
    expect(section(tag, "## Tagline").length).toBeLessThanOrEqual(120);
    expect(launch("description.md").length).toBeLessThanOrEqual(4000);
  });

  it("keeps the X post under 280 with links counted as 23 and tags the event", () => {
    const post = section(launch("x-post.md"), "## X post");
    const counted = post.replace(/\b[\w.-]+\.(com|ng|org)\S*/g, "x".repeat(23));
    expect(counted.length).toBeLessThanOrEqual(280);
    expect(post).toContain("#zurahack");
    expect(post).toContain("@zura_hack");
  });
});
