// Five home solar quotes that people posted in public in Nigeria, typed in by hand (data/real-quotes/). These tests run
// the engine on each one and fail when an answer or a number written in README.md, README.ms.md or the eval report
// no longer matches it, or when a file carries anything that looks like a phone number or an e-mail address.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { loadCatalog } from "@/check/load-catalog";
import { newKey, toEngineInput, type Draft, type ItemRow, type LoadRow, type FuelAnswer } from "@/check/draft";
import { runCheck, type Grid } from "@/engine";

const root = join(__dirname, "..");
const dir = join(root, "data/real-quotes");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const one = (n: number) => n.toFixed(1);

interface RealQuote {
  id: string;
  source: { url: string; site: string; posted: string; by: "buyer" | "installer" };
  seen: string;
  quote: string;
  assumed: string[];
  cityId: string;
  nightHours: number;
  grid: Grid;
  fuel: FuelAnswer;
  presetId: string | null;
  quoteTotal: number | null;
  items: Omit<ItemRow, "key">[];
  loads: LoadRow[];
}

const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
const quotes: RealQuote[] = files.map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
const catalog = loadCatalog();
const report = readdirSync(join(root, "docs/eval")).filter((f) => f.startsWith("real-quotes-")).sort().pop()!;
const reportText = read(`docs/eval/${report}`);
const readme = read("README.md");
const readmeMs = read("README.ms.md");

function draftOf(q: RealQuote): Draft {
  return {
    version: 1,
    items: q.items.map((i) => ({ ...i, key: newKey(i.category) })),
    quoteTotal: q.quoteTotal,
    loads: q.loads.map((l) => ({ ...l })),
    presetId: q.presetId,
    cityId: q.cityId,
    nightHours: q.nightHours,
    grid: q.grid,
    fuel: q.fuel,
  };
}

/** The lines of a markdown section from its heading to the next heading of the same level. */
function sectionOf(text: string, heading: string): string {
  const start = text.indexOf(`\n${heading}\n`);
  expect(start, heading).toBeGreaterThanOrEqual(0);
  const level = heading.split(" ")[0];
  return text.slice(start + heading.length + 2).split(new RegExp(`\\n${level} `))[0] ?? "";
}

describe("real quotes", () => {
  it("keeps five quotes, each with its own public link", () => {
    expect(quotes.length).toBe(5);
    expect(new Set(quotes.map((q) => q.source.url)).size).toBe(5);
    for (const [i, q] of quotes.entries()) {
      expect(`${q.id}.json`).toBe(files[i]);
      expect(q.source.url).toMatch(/^https:\/\//);
    }
  });

  for (const q of quotes) {
    describe(q.id, () => {
      const result = runCheck(toEngineInput(draftOf(q), catalog));
      const night = result.checks.nightBattery;
      const pv = result.checks.panelsWorstMonth.values as { pvKwh: number; needKwh: number; worstMonth: number };
      const section = sectionOf(reportText, `### ${q.id}`);

      it("names only known cities, appliances and parts, and says what was assumed", () => {
        expect(catalog.cities.some((c) => c.id === q.cityId)).toBe(true);
        for (const l of q.loads) expect(catalog.appliances.some((a) => a.id === l.id), l.id).toBe(true);
        for (const i of q.items.filter((x) => x.category === "protection")) expect(catalog.protectionKinds).toContain(i.kind);
        for (const i of q.items.filter((x) => x.category === "battery" && x.chemistry)) expect(catalog.chemistries).toContain(i.chemistry);
        expect(q.assumed.length).toBeGreaterThan(0);
      });

      it("carries no phone number, e-mail address or picture from the post", () => {
        const raw = readFileSync(join(dir, `${q.id}.json`), "utf8");
        expect(raw).not.toMatch(/(\+?234|\b0)[789][01]\d{8}\b/);
        expect(raw).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
        expect(raw).not.toMatch(/\.(jpe?g|png|webp|gif)\b/i);
      });

      it("matches the answer written in the report and both READMEs", () => {
        expect(section).toContain(q.source.url);
        expect(section).toContain(`Answer: ${en.verdict[result.verdict]}.`);
        const row = readme.split("\n").find((l) => l.includes(q.source.url));
        expect(row, "README.md row").toBeDefined();
        expect(row).toContain(en.verdict[result.verdict]);
        const rowMs = readmeMs.split("\n").find((l) => l.includes(q.source.url));
        expect(rowMs, "README.ms.md row").toBeDefined();
        expect(rowMs).toContain(ms.verdict[result.verdict]);
      });

      it("prints the engine's numbers and the quote total in both README rows", () => {
        const row = readme.split("\n").find((l) => l.includes(q.source.url)) ?? "";
        const rowMs = readmeMs.split("\n").find((l) => l.includes(q.source.url)) ?? "";
        const total = `₦${(q.quoteTotal ?? 0).toLocaleString("en-US")}`;
        expect(row).toContain(total);
        expect(rowMs).toContain(total);
        const v = night.values as { hours?: number; nightHours?: number };
        if (row.includes("night hours")) expect(row).toContain(`about ${one(v.hours ?? 0)} of ${v.nightHours} night hours`);
        if (rowMs.includes("jam malam")) expect(rowMs).toContain(`${one(v.hours ?? 0)} daripada ${v.nightHours} jam malam`);
        if (row.includes("kWh a day")) expect(row).toContain(`make ${one(pv.pvKwh)} kWh a day against ${one(pv.needKwh)} kWh needed`);
        if (rowMs.includes("kWh sehari")) expect(rowMs).toContain(`${one(pv.pvKwh)} kWh sehari berbanding ${one(pv.needKwh)} kWh`);
        const kwp = (result.checks.panelRatio.values as { kwp: number }).kwp;
        if (row.includes("kWp")) expect(row).toContain(`${kwp} kWp`);
        if (rowMs.includes("kWp")) expect(rowMs).toContain(`${kwp} kWp`);
      });

      it("quotes the night battery and dullest-month numbers the engine gives", () => {
        if (night.reason === "no_rating") expect(section).toContain("battery size unknown");
        else {
          const v = night.values as { usableKwh: number; hours: number; nightHours: number };
          expect(section).toContain(`${one(v.usableKwh)} kWh usable, about ${one(v.hours)} of ${v.nightHours} night hours`);
        }
        expect(pv.worstMonth).toBe(7);
        expect(section).toContain(`In July the panels make ${one(pv.pvKwh)} kWh a day against ${one(pv.needKwh)} kWh needed`);
      });

      it("lists the safety parts the engine finds missing", () => {
        const missing = (result.checks.safety.values.missingKey as string[] | undefined) ?? [];
        for (const k of missing) expect(section).toContain((en.protection as Record<string, string>)[k]);
      });
    });
  }
});
