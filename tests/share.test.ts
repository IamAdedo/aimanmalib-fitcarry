// Share links (PRD 5.6, ADR 0022): what is stored, for how long, under which id, and what POST /api/share answers.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import limits from "@config/limits.json";
import { openDb } from "@/ai/db";
import { loadCatalog } from "@/check/load-catalog";
import { sampleDraft } from "@/check/samples";
import { toEngineInput, type Draft } from "@/check/draft";
import { runCheck } from "@/engine";
import { cleanDraft, loadShare, newShareId, saveShare, shareIdPattern } from "@/share/store";

const catalog = loadCatalog();
const now = new Date("2026-12-14T10:00:00Z");
const DAY = 86_400_000;

/** A sample quote as the buyer's browser would hold it after the reader: one line carries the words read from a photo. */
function browserDraft(): Draft {
  const draft = sampleDraft(catalog.samples[0]!);
  const [first, ...rest] = draft.items;
  return {
    ...draft,
    items: [{ ...first!, read: { confidence: "high", source: "Mr Ade, 0803 123 4567, 12 Allen Ave", confirmed: true } }, ...rest],
    loads: [...draft.loads, { id: "other-1", qty: 1, dayHours: 1, nightHours: 0, other: { name: "Pump, call 08031234567", watts: 500 } }],
  };
}

describe("cleanDraft", () => {
  it("drops the words read from a quote photo and masks long digit runs in names the buyer typed", () => {
    const clean = cleanDraft(browserDraft())!;
    expect(JSON.stringify(clean)).not.toContain("Allen");
    expect(clean.items.every((i) => i.read === undefined)).toBe(true);
    const other = clean.loads.find((l) => l.other)!;
    expect(other.other!.name).toBe("Pump, call •••••••••••");
  });

  it("keeps everything the engine reads, so the shared result equals the buyer's", () => {
    const draft = browserDraft();
    expect(runCheck(toEngineInput(cleanDraft(draft)!, catalog))).toEqual(runCheck(toEngineInput(draft, catalog)));
  });

  it("refuses a body that is not a form", () => {
    expect(cleanDraft({ items: "x" })).toBeNull();
    expect(cleanDraft(null)).toBeNull();
  });
});

describe("share store", () => {
  it("makes ids of the configured length from the link-safe alphabet", () => {
    const ids = new Set(Array.from({ length: 200 }, () => newShareId()));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(id).toMatch(shareIdPattern());
    expect(newShareId().length).toBe(limits.share.idChars);
  });

  it("returns the stored answers until the configured number of days has passed, then nothing", () => {
    const db = openDb(":memory:");
    const saved = saveShare(db, cleanDraft(browserDraft())!, "ms", now);
    expect(Date.parse(saved.expiresAt) - now.getTime()).toBe(limits.retentionDays.share * DAY);
    const back = loadShare(db, saved.id, new Date(now.getTime() + DAY));
    expect(back?.locale).toBe("ms");
    expect(back?.draft).toEqual(saved.draft);
    expect(loadShare(db, saved.id, new Date(saved.expiresAt))).toBeNull();
  });

  it("deletes expired links when a new one is saved", () => {
    const db = openDb(":memory:");
    saveShare(db, cleanDraft(browserDraft())!, "en", now);
    saveShare(db, cleanDraft(browserDraft())!, "en", new Date(now.getTime() + (limits.retentionDays.share + 1) * DAY));
    expect((db.prepare("SELECT COUNT(*) AS n FROM share").get() as { n: number }).n).toBe(1);
  });

  it("answers null for an unknown or malformed id", () => {
    const db = openDb(":memory:");
    expect(loadShare(db, newShareId(), now)).toBeNull();
    expect(loadShare(db, "../../etc", now)).toBeNull();
    expect(loadShare(db, "", now)).toBeNull();
  });
});

describe("POST /api/share", () => {
  let dir = "";
  let POST: (req: NextRequest) => Promise<Response>;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), "fitcarry-share-"));
    process.env.FITCARRY_DB = join(dir, "test.db");
    ({ POST } = await import("@/app/api/share/route"));
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  async function post(body: unknown, ip = "203.0.113.9") {
    const raw = typeof body === "string" ? body : JSON.stringify(body);
    const res = await POST(new NextRequest("http://localhost/api/share", { method: "POST", body: raw, headers: { "content-type": "application/json", "x-real-ip": ip } }));
    return { status: res.status, json: (await res.json()) as { ok: boolean; path?: string; reason?: string } };
  }

  it("answers a path /s/<id> for a complete form", async () => {
    const { status, json } = await post({ draft: browserDraft() });
    expect(status).toBe(200);
    expect(json.path).toMatch(new RegExp(`^/s/[A-Za-z0-9]{${limits.share.idChars}}$`));
  });

  it("refuses a form the result page could not show, and a body that is not JSON", async () => {
    const empty = { ...browserDraft(), loads: [] };
    expect(await post({ draft: empty })).toEqual({ status: 400, json: { ok: false, reason: "invalid" } });
    expect(await post("not json")).toEqual({ status: 400, json: { ok: false, reason: "empty" } });
  });

  it("stops one visitor at the daily share limit", async () => {
    const ip = "198.51.100.7";
    for (let i = 0; i < limits.perIpPerDay.share; i += 1) expect((await post({ draft: browserDraft() }, ip)).status).toBe(200);
    expect(await post({ draft: browserDraft() }, ip)).toEqual({ status: 429, json: { ok: false, reason: "ip" } });
  });
});
