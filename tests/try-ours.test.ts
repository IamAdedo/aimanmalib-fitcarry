// "No quote to hand? Try ours" (config/check.json tryOurs): the photo the button sends is a made-up quote small enough to
// upload, a live read wins, and when the reader rests the saved reading of the same quote fills the form and says so.
// The judge path in the README starts here, so the saved lines are run through the engine the way a judge would.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import checkConfig from "@config/check.json";
import { loadCatalog, loadTryOurs } from "@/check/load-catalog";
import { emptyDraft, presetLoads, toEngineInput } from "@/check/draft";
import { linesFromReading } from "@/check/from-reading";
import { sampleDraft } from "@/check/samples";
import { readOurs, type TryOurs } from "@/check/try-ours";
import type { ReadOutcome } from "@/check/reader-client";
import type { Reading } from "@/ai/reading";
import { runCheck } from "@/engine";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

const root = join(__dirname, "..");
const o = checkConfig.tryOurs;
const live = { currency: "NGN", items: [], quote_total: 1, unreadable: [] } as unknown as Reading;
const photo = () => vi.fn(async () => new Response(new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" })));

function ours(saved: Reading | null = { ...live, quote_total: 2 }): TryOurs {
  return { photo: o.photo, thumb: o.thumb, saved, savedOn: "2026-12-13" };
}

describe("the photo and its small picture", () => {
  it.each([o.photo, o.thumb])("%s is in public/ and under the size limit", (path) => {
    const file = join(root, "public", path);
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThanOrEqual(o.maxBytes);
  });

  it("the source is a made-up quote from the reader eval, and the saved reading is of the same sample", () => {
    expect(existsSync(join(root, o.source))).toBe(true);
    const t = loadTryOurs()!;
    expect(t.saved?.items.length).toBeGreaterThan(0);
    expect(t.savedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(loadTryOurs({ ...o, enabled: false })).toBeNull();
    expect(loadTryOurs({ ...o, savedReading: "missing" })).toMatchObject({ saved: null, savedOn: null });
  });
});

describe("readOurs", () => {
  it("sends our photo as an image file and keeps a live reading", async () => {
    const get = photo();
    const read = vi.fn<(f: File) => Promise<ReadOutcome>>(async () => ({ ok: true, reading: live }));
    const out = await readOurs(ours(), read, get as unknown as typeof fetch);
    expect(get).toHaveBeenCalledWith(o.photo);
    const sent = read.mock.calls[0]![0];
    expect(sent.name).toBe(o.photo.split("/").pop());
    expect(sent.type).toBe("image/jpeg");
    expect(out).toEqual({ ok: true, reading: live, saved: false });
  });

  it.each(["resting", "limit", "api"] as const)("falls back to the saved reading when the reader says %s", async (problem) => {
    const out = await readOurs(ours(), async () => ({ ok: false, problem }), photo() as unknown as typeof fetch);
    expect(out).toMatchObject({ ok: true, saved: true, problem });
    expect(out.ok && out.reading.quote_total).toBe(2);
  });

  it("falls back when the photo itself cannot be fetched, and reports the problem when nothing is saved", async () => {
    const broken = vi.fn(async () => new Response("", { status: 404 })) as unknown as typeof fetch;
    const never = vi.fn(async (): Promise<ReadOutcome> => ({ ok: true, reading: live }));
    expect(await readOurs(ours(), never, broken)).toMatchObject({ ok: true, saved: true, problem: "network" });
    expect(never).not.toHaveBeenCalled();
    expect(await readOurs(ours(null), async () => ({ ok: false, problem: "resting" }), photo() as unknown as typeof fetch)).toEqual({
      ok: false,
      problem: "resting",
    });
  });
});

describe("the judge path from Try ours", () => {
  it("the saved lines, Family house and Lagos give sample A's verdict and the same check results", () => {
    const catalog = loadCatalog();
    const lines = linesFromReading(loadTryOurs()!.saved!, catalog)!;
    expect(lines.items).toHaveLength(4);
    const draft = {
      ...emptyDraft(catalog),
      items: lines.items,
      quoteTotal: lines.quoteTotal ?? null,
      presetId: "family_house",
      loads: presetLoads(catalog, "family_house"),
      cityId: "lagos",
    };
    const judge = runCheck(toEngineInput(draft, catalog));
    const sampleA = catalog.samples.find((s) => s.id === "a")!;
    const sample = runCheck(toEngineInput(sampleDraft(sampleA), catalog));
    expect(judge.verdict).toBe(sample.verdict);
    for (const key of ["nightBattery", "panelsWorstMonth", "voltage"] as const) {
      expect(judge.checks[key]).toEqual(sample.checks[key]);
    }
  });

  it("the README steps name the button the site shows, in both languages", () => {
    expect(readFileSync(join(root, "README.md"), "utf8")).toContain(`"${en.check.reader.ours}"`);
    expect(readFileSync(join(root, "README.ms.md"), "utf8")).toContain(`«${ms.check.reader.ours}»`);
  });
});
