// H6: real cost per call is logged from usage; per-IP, daily, total and build caps are enforced.
import { describe, expect, it } from "vitest";
import { openDb } from "@/ai/db";
import { checkAllowance, costUsd, countIp, hashIp, recordUsage } from "@/ai/limits";
import limits from "@config/limits.json";
import model from "@config/model.json";
import en from "@messages/en.json";
import ms from "@messages/ms.json";
import { askProblemFor } from "@/check/ask-client";
import { problemFor } from "@/check/reader-client";

const now = new Date("2026-12-14T10:00:00Z");
const prices = { m: { input: 4, cacheWrite: 5, cacheRead: 0.2, output: 20 }, unlisted: { input: 10, cacheWrite: 12.5, cacheRead: 1, output: 50 } };
const spend = (db: ReturnType<typeof openDb>, usd: number, opts: { build?: boolean; at?: Date } = {}) =>
  // 1,000,000 output tokens at $20/M = $20, so usd/20 million tokens cost `usd`.
  recordUsage(db, { task: "extract", model: "m", servedBy: "m", uses: [{ model: "m", input_tokens: 0, output_tokens: (usd / 20) * 1_000_000 }], now: opts.at ?? now, build: opts.build }, prices);

describe("cost from usage", () => {
  it("multiplies each token kind by its configured price", () => {
    const usd = costUsd([{ model: "m", input_tokens: 1000, output_tokens: 500, cache_read_input_tokens: 2000, cache_creation_input_tokens: 100 }], prices);
    expect(usd).toBeCloseTo((1000 * 4 + 500 * 20 + 2000 * 0.2 + 100 * 5) / 1e6, 10);
  });

  it("prices an unknown (fallback) model at the most expensive row", () => {
    expect(costUsd([{ model: "other", input_tokens: 1e6, output_tokens: 0 }], prices)).toBe(10);
  });

  it("logs each call with its cost in the usage table", () => {
    const db = openDb(":memory:");
    const usd = recordUsage(db, { task: "extract", model: "m", servedBy: "m2", uses: [{ model: "m", input_tokens: 2000, output_tokens: 1000 }], now, stopReason: "end_turn" }, prices);
    const row = db.prepare("SELECT * FROM usage").get() as Record<string, unknown>;
    expect(row).toMatchObject({ task: "extract", served_by: "m2", input_tokens: 2000, output_tokens: 1000, day: "2026-12-14", stop_reason: "end_turn" });
    expect(row.usd).toBeCloseTo(usd, 12);
  });

  it("has a price row for the configured model and an 'unlisted' row at least as expensive", () => {
    const table = model.priceUsdPerMillionTokens as Record<string, unknown>;
    const own = table[model.model] as Record<string, number>;
    const unlisted = table.unlisted as Record<string, number>;
    for (const k of ["input", "cacheWrite", "cacheRead", "output"]) {
      expect(own[k]).toBeGreaterThan(0);
      expect(unlisted[k]).toBeGreaterThanOrEqual(own[k]!);
    }
  });
});

describe("caps", () => {
  const ask = (db: ReturnType<typeof openDb>, extra: Partial<Parameters<typeof checkAllowance>[1]> = {}, cfg = limits) =>
    checkAllowance(db, { task: "extract", ipHash: "ip1", now, ...extra }, cfg);

  it("allows a fresh visitor", () => {
    expect(ask(openDb(":memory:"))).toEqual({ ok: true });
  });

  it("stops a visitor after the per-IP daily count, and resets the next day", () => {
    const db = openDb(":memory:");
    for (let i = 0; i < limits.perIpPerDay.extract; i++) countIp(db, "ip1", "extract", now);
    expect(ask(db)).toEqual({ ok: false, reason: "ip" });
    expect(ask(db, { ipHash: "ip2" })).toEqual({ ok: true });
    expect(ask(db, { task: "ask" })).toEqual({ ok: true });
    expect(ask(db, { now: new Date("2026-12-15T00:00:01Z") })).toEqual({ ok: true });
  });

  it("stops everyone once the daily USD cap is reached, and lets them in again the next day", () => {
    const db = openDb(":memory:");
    spend(db, limits.costUsd.daily - 0.01);
    expect(ask(db)).toEqual({ ok: true });
    spend(db, 0.01);
    expect(ask(db)).toEqual({ ok: false, reason: "daily" });
    expect(ask(db, { now: new Date("2026-12-15T08:00:00Z") })).toEqual({ ok: true });
  });

  it("stops everything once the total USD cap is reached, across days and build runs", () => {
    const db = openDb(":memory:");
    const days = Math.ceil(limits.costUsd.total / limits.costUsd.daily);
    for (let d = 0; d < days; d++) spend(db, limits.costUsd.total / days + 0.001, { at: new Date(Date.UTC(2026, 11, 1 + d, 9)) });
    expect(ask(db)).toEqual({ ok: false, reason: "total" });
    expect(ask(db, { build: true })).toEqual({ ok: false, reason: "total" });
  });

  it("keeps build (eval) spend under its own cap without using up the visitors' day", () => {
    const db = openDb(":memory:");
    spend(db, limits.costUsd.build, { build: true });
    expect(ask(db, { build: true, ipHash: null })).toEqual({ ok: false, reason: "build" });
    expect(ask(db)).toEqual({ ok: true });
  });

  it("refuses when the AI switch is off or the paid period has ended", () => {
    const db = openDb(":memory:");
    expect(ask(db, {}, { ...limits, aiEnabled: false })).toEqual({ ok: false, reason: "off" });
    const after = new Date(Date.parse(`${limits.costUsd.totalUntil}T23:59:59Z`) + 1000);
    expect(ask(db, { now: after })).toEqual({ ok: false, reason: "ended" });
  });
});

describe("visitor IP hashing", () => {
  it("is stable within a day, changes the next day, and never stores the raw IP", () => {
    const db = openDb(":memory:");
    const a = hashIp(db, "203.0.113.9", now);
    expect(hashIp(db, "203.0.113.9", now)).toBe(a);
    expect(hashIp(db, "203.0.113.10", now)).not.toBe(a);
    expect(hashIp(db, "203.0.113.9", new Date("2026-12-15T01:00:00Z"))).not.toBe(a);
    countIp(db, a, "extract", now);
    const dump = JSON.stringify(db.prepare("SELECT * FROM ip_count").all()) + JSON.stringify(db.prepare("SELECT * FROM day_salt").all());
    expect(dump).not.toContain("203.0.113.9");
  });
});

// ADR 0041: judging week. The daily cap and the per-visitor reads go up; the total, and so the most we can spend, stays.
describe("judging-week limits", () => {
  it("allows $8 a day and 10 quote reads per visitor, with the $40 total unchanged", () => {
    expect(limits.costUsd.daily).toBe(8);
    expect(limits.perIpPerDay.extract).toBe(10);
    expect(limits.costUsd.total).toBe(40);
    expect(limits.costUsd.daily).toBeLessThan(limits.costUsd.total);
  });

  it("tells the visitor to come back tomorrow, not that something broke, when the day or their reads are used up", () => {
    const db = openDb(":memory:");
    spend(db, limits.costUsd.daily);
    const day = checkAllowance(db, { task: "extract", ipHash: "ip9", now }, limits);
    expect(day).toEqual({ ok: false, reason: "daily" });
    for (const reason of ["daily", "ip"]) {
      expect(problemFor(reason)).toBe("limit");
      expect(askProblemFor(reason)).toBe("limit");
    }
    for (const m of [en, ms]) {
      expect(m.check.reader.error.limit).not.toMatch(/error|wrong|ralat|gagal/i);
      expect(m.ask.error.limit).not.toMatch(/error|wrong|ralat|gagal/i);
    }
  });
});
