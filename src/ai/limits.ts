// Server only. Per-IP daily counts, global USD caps and the AI switch (PRD 5.7, H6). Every value comes from
// config/limits.json; cost is computed from each response's usage times config/model.json prices.
import { createHash, randomBytes } from "node:crypto";
import type { Db } from "./db";
import { limitsConfig, priceFor, type LimitsConfig } from "./settings";

export type Task = "extract" | "ask" | "share";
export type Blocked = "off" | "ip" | "daily" | "total" | "build" | "ended";
export type Allowance = { ok: true } | { ok: false; reason: Blocked };

export type TokenUse = {
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

export const utcDay = (now: Date) => now.toISOString().slice(0, 10);

/** Hash of the visitor IP with a random salt that changes every UTC day; the raw IP is never stored. */
export function hashIp(db: Db, ip: string, now: Date): string {
  const day = utcDay(now);
  db.prepare("INSERT OR IGNORE INTO day_salt (day, salt) VALUES (?, ?)").run(day, randomBytes(16).toString("hex"));
  db.prepare("DELETE FROM day_salt WHERE day < ?").run(day);
  const { salt } = db.prepare("SELECT salt FROM day_salt WHERE day = ?").get(day) as { salt: string };
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export function costUsd(uses: TokenUse[], prices?: Record<string, unknown>): number {
  let usd = 0;
  for (const use of uses) {
    const p = priceFor(use.model, prices);
    usd +=
      (use.input_tokens * p.input +
        use.output_tokens * p.output +
        (use.cache_read_input_tokens ?? 0) * p.cacheRead +
        (use.cache_creation_input_tokens ?? 0) * p.cacheWrite) /
      1_000_000;
  }
  return usd;
}

const spent = (db: Db, where = "", ...args: unknown[]) =>
  (db.prepare(`SELECT COALESCE(SUM(usd), 0) AS usd FROM usage ${where}`).get(...args) as { usd: number }).usd;

/** Checks the switch, the period, the global caps and (for visitors) the per-IP count. Does not count anything. */
export function checkAllowance(
  db: Db,
  opts: { task: Task; ipHash: string | null; now: Date; build?: boolean },
  limits: LimitsConfig = limitsConfig,
): Allowance {
  if (!limits.aiEnabled) return { ok: false, reason: "off" };
  if (opts.now.getTime() > Date.parse(`${limits.costUsd.totalUntil}T23:59:59Z`)) return { ok: false, reason: "ended" };
  if (spent(db) >= limits.costUsd.total) return { ok: false, reason: "total" };
  if (opts.build) {
    if (spent(db, "WHERE build = 1") >= limits.costUsd.build) return { ok: false, reason: "build" };
    return { ok: true };
  }
  if (spent(db, "WHERE day = ? AND build = 0", utcDay(opts.now)) >= limits.costUsd.daily) return { ok: false, reason: "daily" };
  if (opts.ipHash !== null) {
    const row = db
      .prepare("SELECT n FROM ip_count WHERE day = ? AND ip_hash = ? AND task = ?")
      .get(utcDay(opts.now), opts.ipHash, opts.task) as { n: number } | undefined;
    if ((row?.n ?? 0) >= limits.perIpPerDay[opts.task]) return { ok: false, reason: "ip" };
  }
  return { ok: true };
}

/** Counts one model call against the visitor's daily allowance. */
export function countIp(db: Db, ipHash: string, task: Task, now: Date): void {
  db.prepare(
    `INSERT INTO ip_count (day, ip_hash, task, n) VALUES (?, ?, ?, 1)
     ON CONFLICT(day, ip_hash, task) DO UPDATE SET n = n + 1`,
  ).run(utcDay(now), ipHash, task);
  db.prepare("DELETE FROM ip_count WHERE day < ?").run(utcDay(now));
}

/** Logs one response's usage and its cost; returns the cost in USD. */
export function recordUsage(
  db: Db,
  entry: { task: Task; model: string; servedBy: string; uses: TokenUse[]; now: Date; build?: boolean; stopReason?: string | null },
  prices?: Record<string, unknown>,
): number {
  const usd = costUsd(entry.uses, prices);
  const sum = (key: keyof TokenUse) => entry.uses.reduce((n, u) => n + (Number(u[key]) || 0), 0);
  db.prepare(
    `INSERT INTO usage (at, day, task, model, served_by, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, usd, build, stop_reason)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    entry.now.toISOString(),
    utcDay(entry.now),
    entry.task,
    entry.model,
    entry.servedBy,
    sum("input_tokens"),
    sum("output_tokens"),
    sum("cache_read_input_tokens"),
    sum("cache_creation_input_tokens"),
    usd,
    entry.build ? 1 : 0,
    entry.stopReason ?? null,
  );
  return usd;
}
