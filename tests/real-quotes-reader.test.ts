// The live quote reader on the five public quotes (data/real-quotes/read/). Each reading is what POST /api/extract
// returned for the post pasted in as text. These tests compare it with the hand-typed file of the same quote, run the
// engine on the reader's own lines, and fail when README.md, README.ms.md or the reader report says something else.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import limits from "../config/limits.json";
import model from "../config/model.json";
import { readingSchema } from "@/ai/reading";
import { loadCatalog } from "@/check/load-catalog";
import { linesFromReading } from "@/check/from-reading";
import { toEngineInput, type Draft, type ItemRow } from "@/check/draft";
import { runCheck } from "@/engine";
import { realQuoteDraft as draftOf } from "./support/real-quotes";

const root = join(__dirname, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const typedDir = "data/real-quotes";
const readDir = "data/real-quotes/read";
const catalog = loadCatalog();

const typedFiles = readdirSync(join(root, typedDir)).filter((f) => f.endsWith(".json")).sort();
const readFiles = readdirSync(join(root, readDir)).filter((f) => f.endsWith(".json")).sort();
const report = readdirSync(join(root, "docs/eval")).filter((f) => f.startsWith("reader-real-quotes-")).sort().pop()!;
const reportText = read(`docs/eval/${report}`);
const readme = read("README.md");
const readmeMs = read("README.ms.md");

interface Typed {
  id: string;
  source: { url: string };
  cityId: string;
  nightHours: number;
  grid: Draft["grid"];
  fuel: Draft["fuel"];
  presetId: string | null;
  quoteTotal: number | null;
  items: Omit<ItemRow, "key">[];
  loads: Draft["loads"];
}

interface ReaderRun {
  id: string;
  read: string;
  input: string;
  promptVersion: string;
  model: string;
  costUsd: number;
  stopReason: string;
  reading: unknown;
}

const lineTotals = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null && x > 0).sort((a, b) => a - b);

describe("real quotes read by the live quote reader", () => {
  it("has one reading for every typed quote", () => {
    expect(readFiles).toEqual(typedFiles);
  });

  let totalCost = 0;
  for (const file of readFiles) {
    const run = JSON.parse(read(`${readDir}/${file}`)) as ReaderRun;
    const typed = JSON.parse(read(`${typedDir}/${file}`)) as Typed;
    const reading = readingSchema.parse(run.reading);
    totalCost += run.costUsd;

    describe(run.id, () => {
      it("is a stored reading of pasted text, with no text from the post", () => {
        expect(run.id).toBe(typed.id);
        expect(run.input).toBe("text");
        expect(run.promptVersion).toBe(model.promptVersion);
        expect(run.stopReason).toBe("end_turn");
        for (const item of reading.items) expect(item.source_text).toBe("");
        const raw = read(`${readDir}/${file}`);
        expect(raw).not.toMatch(/(\+?234|\b0)[789][01]\d{8}\b/);
        expect(raw).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
      });

      it("reads the same total and the same priced lines as the hand-typed quote", () => {
        expect(reading.quote_total).toBe(typed.quoteTotal);
        const typedTotals = lineTotals(typed.items.map((i) => (i.unitPrice === null ? null : (i.qty ?? 1) * i.unitPrice)));
        expect(lineTotals(reading.items.map((i) => i.line_total))).toEqual(typedTotals);
      });

      it("gives the same answer as the hand-typed quote from the reader's lines as they come", () => {
        const lines = linesFromReading(reading, catalog);
        expect(lines).not.toBeNull();
        const fromReader = runCheck(toEngineInput(draftOf(typed, lines!.items, lines!.quoteTotal), catalog));
        const fromTyped = runCheck(toEngineInput(draftOf(typed, typed.items, typed.quoteTotal), catalog));
        expect(fromReader.verdict).toBe(fromTyped.verdict);
      });

      it("is described the same way in both READMEs and the report", () => {
        const priced = lineTotals(reading.items.map((i) => i.line_total)).length;
        const lines = `${reading.items.length} lines`;
        const row = readme.split("\n").find((l) => l.includes(typed.source.url)) ?? "";
        const rowMs = readmeMs.split("\n").find((l) => l.includes(typed.source.url)) ?? "";
        expect(row).toContain(lines);
        expect(rowMs).toContain(`${reading.items.length} baris`);
        if (priced > 0) {
          expect(row).toContain(`${priced} of ${priced} prices right`);
          expect(rowMs).toContain(`${priced} daripada ${priced} harga betul`);
        } else {
          expect(row).toContain("no prices per line in the post");
          expect(rowMs).toContain("tiada harga setiap baris dalam hantaran");
        }
        const section = reportText.split(`\n### ${run.id}\n`)[1]?.split("\n### ")[0] ?? "";
        expect(section, "report section").not.toBe("");
        expect(section).toContain(`$${run.costUsd.toFixed(4)}`);
        expect(section).toContain(en.verdict[runCheck(toEngineInput(draftOf(typed, typed.items, typed.quoteTotal), catalog)).verdict]);
        for (const note of reading.unreadable) expect(section).toContain(note);
      });

      it("says in both READMEs what the reader missed against the typed quote", () => {
        const lastCell = (text: string) =>
          (text.split("\n").find((l) => l.includes(typed.source.url)) ?? "").split("|").slice(-2, -1)[0]?.trim() ?? "";
        const cell = lastCell(readme);
        const cellMs = lastCell(readmeMs);
        // "Nothing" is only true while every priced line and the total match (the test above).
        expect(cell.startsWith("Nothing;")).toBe(true);
        expect(cellMs.startsWith("Tiada;")).toBe(true);
        const unsure = reading.items.filter((i) => i.confidence !== "high").length;
        expect(cell).toContain(`${unsure} of ${reading.items.length} lines marked unsure`);
        expect(cellMs).toContain(`${unsure} daripada ${reading.items.length} baris ditanda kurang pasti`);
        const typedVolts = typed.items.some((i) => i.category === "battery" && i.volts != null);
        const readVolts = reading.items.some((i) => i.category === "battery" && i.spec.v != null);
        const voltsLeftEmpty = typedVolts && !readVolts;
        expect(cell.includes("battery voltage left empty")).toBe(voltsLeftEmpty);
        expect(cellMs.includes("voltan bateri dibiar kosong")).toBe(voltsLeftEmpty);
      });
    });
  }

  it("states the total cost, and it is inside the daily cap", () => {
    expect(totalCost).toBeLessThan(limits.costUsd.daily);
    expect(reportText).toContain(`$${totalCost.toFixed(2)}`);
  });
});
