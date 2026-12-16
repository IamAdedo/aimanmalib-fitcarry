// Counts how often the live site was used, without naming anyone:  npm run usage:count -- <path to fitcarry.db>
// Prints JSON totals only: no quote text, prices, share ids or address hashes. Our own runs (data/own-runs.json), runs
// marked as build runs and the made-up samples are counted apart, so "outside" holds only use we cannot explain as ours.
// The database is opened read-only, copied to a temporary folder and counted there; a wrong path is an error, not a new
// empty file. What the site never records is listed in NOT_RECORDED (ADR 0039).
import Database from "better-sqlite3";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { toEngineInput, type Draft } from "@/check/draft";
import type { Catalog } from "@/check/catalog";
import { loadCatalog } from "@/check/load-catalog";
import type { Sample } from "@/check/samples";
import { runCheck } from "@/engine";
import type { Db } from "@/ai/db";

export interface OwnRun {
  from: string;
  to: string;
  what: string;
}

/** Every event falls in exactly one group; `outside` is what is left after the other three. */
export interface Split {
  total: number;
  ownRuns: number;
  sample: number;
  outside: number;
}

export interface UsageCount {
  firstEvent: string | null;
  lastEvent: string | null;
  quotesRead: Split;
  askQuestions: Split;
  shareLinks: Split;
  outsideShareLinks: { answers: Record<string, number>; states: Record<string, number>; days: Record<string, number> };
  notRecorded: string[];
}

export const NOT_RECORDED = [
  "country or city of the visitor",
  "checks finished without the quote reader, Ask or a share link: they run in the browser",
  "a photo or text already read before: the saved reading is returned and nothing is added",
  "share links older than the days they are kept",
];

type Line = { qty?: number | null; unitPrice?: number | null };
type Group = "ownRuns" | "sample" | "outside";

const ownRunAt = (at: string, runs: readonly OwnRun[]) =>
  runs.some((r) => Date.parse(at) >= Date.parse(r.from) && Date.parse(at) <= Date.parse(r.to));

const lineKey = (lines: readonly Line[]) => lines.map((l) => `${l.qty ?? "-"}x${l.unitPrice ?? "-"}`).sort().join("|");

/** A shared sample is still a sample when its id was lost on the way, as after reading the photo of it. */
const isSampleDraft = (draft: Draft, samples: readonly Sample[]) =>
  draft.sampleId !== undefined || samples.some((s) => s.quoteTotal === draft.quoteTotal && lineKey(s.items) === lineKey(draft.items));

const isSampleReading = (reading: { quote_total?: number | null; items?: unknown[] }, samples: readonly Sample[]) =>
  samples.some((s) => s.quoteTotal !== null && s.quoteTotal === reading.quote_total && s.items.length === reading.items?.length);

function split(groups: readonly Group[]): Split {
  const n = (g: Group) => groups.filter((x) => x === g).length;
  return { total: groups.length, ownRuns: n("ownRuns"), sample: n("sample"), outside: n("outside") };
}

const add = (tally: Record<string, number>, key: string) => {
  tally[key] = (tally[key] ?? 0) + 1;
};

export function countUsage(db: Db, runs: readonly OwnRun[], catalog: Catalog): UsageCount {
  // One question to Ask can take several model calls; they share one `at`.
  const usage = db.prepare("SELECT at, task, MAX(build) AS build FROM usage WHERE task = 'ask' GROUP BY at UNION ALL SELECT at, task, build FROM usage WHERE task = 'extract'").all() as {
    at: string;
    task: "ask" | "extract";
    build: number;
  }[];
  const readings = new Map(
    (db.prepare("SELECT created_at AS at, reading FROM read_cache").all() as { at: string; reading: string }[]).map((r) => [r.at, r.reading]),
  );
  const shares = db.prepare("SELECT created_at AS at, draft FROM share").all() as { at: string; draft: string }[];

  const groupOf = (e: { at: string; task: "ask" | "extract"; build: number }): Group => {
    if (e.build === 1 || ownRunAt(e.at, runs)) return "ownRuns";
    const reading = e.task === "extract" ? readings.get(e.at) : undefined;
    return reading && isSampleReading(JSON.parse(reading) as { quote_total?: number | null; items?: unknown[] }, catalog.samples) ? "sample" : "outside";
  };

  const outside: UsageCount["outsideShareLinks"] = { answers: {}, states: {}, days: {} };
  const shareGroups = shares.map(({ at, draft: raw }): Group => {
    const draft = JSON.parse(raw) as Draft;
    if (ownRunAt(at, runs)) return "ownRuns";
    if (isSampleDraft(draft, catalog.samples)) return "sample";
    add(outside.answers, runCheck(toEngineInput(draft, catalog)).verdict);
    add(outside.states, catalog.cities.find((c) => c.id === draft.cityId)?.state ?? "unknown");
    add(outside.days, at.slice(0, 10));
    return "outside";
  });

  const times = [...usage, ...shares].map((e) => e.at).sort();
  return {
    firstEvent: times[0] ?? null,
    lastEvent: times.at(-1) ?? null,
    quotesRead: split(usage.filter((e) => e.task === "extract").map(groupOf)),
    askQuestions: split(usage.filter((e) => e.task === "ask").map(groupOf)),
    shareLinks: split(shareGroups),
    outsideShareLinks: outside,
    notRecorded: NOT_RECORDED,
  };
}

/** Runs `count` on a temporary copy of the database, so counting never holds or changes the live file. */
export async function withCopy<T>(file: string, count: (db: Db) => T): Promise<T> {
  if (!existsSync(file)) throw new Error(`No database at ${file}`);
  const dir = mkdtempSync(join(tmpdir(), "fitcarry-usage-"));
  try {
    const live = new Database(file, { readonly: true, fileMustExist: true });
    try {
      await live.backup(join(dir, "copy.db"));
    } finally {
      live.close();
    }
    const copy = new Database(join(dir, "copy.db"), { readonly: true, fileMustExist: true });
    try {
      return count(copy);
    } finally {
      copy.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export const loadOwnRuns = (): OwnRun[] =>
  (JSON.parse(readFileSync(join(process.cwd(), "data/own-runs.json"), "utf8")) as { runs: OwnRun[] }).runs;

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Usage: npm run usage:count -- <path to fitcarry.db>");
  const count = await withCopy(resolve(file), (db) => countUsage(db, loadOwnRuns(), loadCatalog()));
  console.log(JSON.stringify({ countedAt: new Date().toISOString(), ...count }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
