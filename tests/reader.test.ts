// "Read my quote" on step 1: a reading from /api/extract becomes editable form lines, unsure lines wait for the buyer,
// failures map to a message the buyer can act on, and AI switched off in config means the hand-entry form alone.
// The reading is a frozen made-up fixture (tests/fixtures/reading-a.json), not a model answer.
import { describe, expect, it } from "vitest";
import fixture from "./fixtures/reading-a.json";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { readingSchema } from "@/ai/reading";
import { readerAvailable } from "@/ai/available";
import { loadCatalog } from "@/check/load-catalog";
import { linesFromReading, unconfirmed } from "@/check/from-reading";
import { emptyDraft, presetLoads, toEngineInput, type Draft } from "@/check/draft";
import { precheck, problemFor, type ReadProblem } from "@/check/reader-client";
import { runCheck } from "@/engine";

const catalog = loadCatalog();
const reading = readingSchema.parse(fixture);

describe("reading to form lines", () => {
  const lines = linesFromReading(reading, catalog)!;

  it("keeps every line the form can show, with its numbers", () => {
    expect(lines.items.map((r) => r.category)).toEqual(["inverter", "battery", "panel", "protection"]);
    const [inverter, battery, panel, labour] = lines.items;
    expect(inverter).toMatchObject({ qty: 1, kva: 5, watts: 4000, systemVolts: 48, unitPrice: 650000 });
    // No unit price printed: the line total is split over the quantity.
    expect(battery).toMatchObject({ qty: 2, volts: 12, ah: 200, chemistry: "tubular", unitPrice: 280000 });
    expect(panel).toMatchObject({ qty: 2, watts: 550 });
    expect(labour).toMatchObject({ category: "protection", kind: "labour", qty: 1 });
    expect(lines.quoteTotal).toBe(1800000);
    expect(lines.notes).toEqual(reading.unreadable);
  });

  it("marks only low-confidence lines as waiting for the buyer", () => {
    const waiting = unconfirmed(lines.items);
    expect(waiting.map((r) => r.category)).toEqual(["panel"]);
    expect(waiting[0]!.read?.source).toBe(fixture.items[2]!.source_text);
    expect(lines.items.filter((r) => r.read?.confirmed)).toHaveLength(3);
  });

  it("gives the engine the same answer as the typed quote once confirmed", () => {
    const draft: Draft = { ...emptyDraft(catalog), items: lines.items, quoteTotal: lines.quoteTotal, loads: presetLoads(catalog, "family_house") };
    expect(runCheck(toEngineInput(draft, catalog)).verdict).toBe("dont_pay_yet");
  });

  it("maps kW, kWh and categories the form has no line for", () => {
    const item = (category: string, spec: Partial<(typeof reading.items)[number]["spec"]>) => ({
      ...reading.items[0]!,
      category,
      spec: { ...reading.items[0]!.spec, w: null, kva: null, v: null, ...spec },
    });
    const more = readingSchema.parse({
      ...fixture,
      items: [item("panel", { kw: 0.45 }), item("battery", { v: 48, kwh: 4.8 }), item("spd", {}), item("changeover", {})],
    });
    const rows = linesFromReading(more, catalog)!.items;
    expect(rows[0]!.watts).toBe(450);
    expect(rows[1]!.ah).toBe(100);
    expect(rows[2]).toMatchObject({ category: "protection", kind: "spd" });
    expect(rows[3]!.category).toBe("other");
  });

  it("returns nothing when the reading holds no lines", () => {
    expect(linesFromReading({ ...reading, items: [] }, catalog)).toBeNull();
  });
});

describe("reader failures", () => {
  it("sorts every server reason into a problem with a message in both languages", () => {
    const reasons = ["empty", "type", "too_big", "pages", "text_long", "unreadable", "ip", "daily", "total", "build", "ended", "off", "no_key", "refusal", "truncated", "invalid", "api"];
    const problems = new Set<ReadProblem>([...reasons.map(problemFor), "network"]);
    for (const p of problems) {
      expect(en.check.reader.error[p], p).toBeTruthy();
      expect(ms.check.reader.error[p], p).toBeTruthy();
    }
    expect(problemFor("no_key")).toBe("resting");
    expect(problemFor("daily")).toBe("limit");
    expect(problemFor("constructor")).toBe("api");
    expect(problemFor(undefined)).toBe("api");
  });

  it("refuses empty and oversized input before uploading", () => {
    expect(precheck("   ")).toBe("empty");
    expect(precheck("1 x 5KVA inverter")).toBeNull();
    expect(precheck("x".repeat(100_000))).toBe("size");
    expect(precheck(new File([], "q.jpg"))).toBe("empty");
    expect(precheck(new File([new Uint8Array(64 * 1024 * 1024)], "q.jpg"))).toBe("size");
  });
});

describe("reader switch", () => {
  it("is off when AI is switched off in config, whatever the environment says", () => {
    expect(readerAvailable({ ANTHROPIC_API_KEY: "set", FITCARRY_READER: "on" }, { aiEnabled: false })).toBe(false);
  });

  it("is on with a key, off without one, and on for browser tests that answer with a fixture", () => {
    expect(readerAvailable({ ANTHROPIC_API_KEY: "set" }, { aiEnabled: true })).toBe(true);
    expect(readerAvailable({}, { aiEnabled: true })).toBe(false);
    expect(readerAvailable({ FITCARRY_READER: "on" }, { aiEnabled: true })).toBe(true);
  });
});
