// The use count (ADR 0039): which events count as ours, as a sample or as outside use, and that nothing but totals leaves it.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/ai/db";
import type { Draft } from "@/check/draft";
import { loadCatalog } from "@/check/load-catalog";
import { sampleDraft } from "@/check/samples";
import { countUsage, loadOwnRuns, withCopy, type OwnRun } from "../scripts/usage-count";

const catalog = loadCatalog();
const sample = catalog.samples[0]!;
const city = catalog.cities.find((c) => c.id !== sample.cityId)!;
const runs: OwnRun[] = [{ from: "2030-01-01T10:00:00Z", to: "2030-01-01T11:00:00Z", what: "ours" }];
const inside = "2030-01-01T10:30:00.000Z";
const later = "2030-01-02T09:00:00.000Z";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:");
});
afterEach(() => {
  db.close();
});

const usage = (at: string, task: string, build = 0) =>
  db
    .prepare(
      `INSERT INTO usage (at, day, task, model, served_by, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, usd, build)
       VALUES (?, ?, ?, 'm', 'm', 1, 1, 0, 0, 0.01, ?)`,
    )
    .run(at, at.slice(0, 10), task, build);
const reading = (at: string, value: unknown) =>
  db.prepare("INSERT INTO read_cache (key, reading, model, created_at) VALUES (?, ?, 'm', ?)").run(`k-${at}`, JSON.stringify(value), at);
let links = 0;
const share = (at: string, draft: Draft) =>
  db.prepare("INSERT INTO share (id, draft, locale, created_at, expires_at) VALUES (?, ?, 'en', ?, ?)").run(`secret-${(links += 1)}`, JSON.stringify(draft), at, at);

const ownQuote = (): Draft => {
  const draft = sampleDraft(sample);
  delete draft.sampleId;
  draft.items[0] = { ...draft.items[0]!, unitPrice: 987654, label: "Inverter from Mama Ngozi" };
  return { ...draft, quoteTotal: 7654321, cityId: city.id };
};

describe("usage count", () => {
  it("gives zeros for an empty database", () => {
    const count = countUsage(db, runs, catalog);
    for (const part of [count.quotesRead, count.askQuestions, count.shareLinks]) expect(part).toEqual({ total: 0, ownRuns: 0, sample: 0, outside: 0 });
    expect(count.firstEvent).toBeNull();
  });

  it("puts readings into own runs, sample and outside", () => {
    usage(inside, "extract");
    usage(later, "extract", 1);
    usage("2030-01-02T09:01:00.000Z", "extract");
    reading("2030-01-02T09:01:00.000Z", { quote_total: sample.quoteTotal, items: sample.items });
    usage("2030-01-02T09:02:00.000Z", "extract");
    reading("2030-01-02T09:02:00.000Z", { quote_total: 7654321, items: sample.items });
    usage("2030-01-02T09:03:00.000Z", "extract"); // a failed reading saves nothing
    expect(countUsage(db, runs, catalog).quotesRead).toEqual({ total: 5, ownRuns: 2, sample: 1, outside: 2 });
  });

  it("counts one question to Ask once, however many model calls it took", () => {
    usage(later, "ask");
    usage(later, "ask");
    usage(inside, "ask");
    expect(countUsage(db, runs, catalog).askQuestions).toEqual({ total: 2, ownRuns: 1, sample: 0, outside: 1 });
  });

  it("knows a shared sample without its id, and runs the engine on outside links", () => {
    const lostId = sampleDraft(sample);
    delete lostId.sampleId;
    share(later, sampleDraft(sample));
    share(later, lostId);
    share(inside, ownQuote());
    share(later, ownQuote());
    const count = countUsage(db, runs, catalog);
    expect(count.shareLinks).toEqual({ total: 4, ownRuns: 1, sample: 2, outside: 1 });
    expect(Object.values(count.outsideShareLinks.answers)).toEqual([1]);
    expect(count.outsideShareLinks.states).toEqual({ [city.state]: 1 });
    expect(count.outsideShareLinks.days).toEqual({ "2030-01-02": 1 });
  });

  it("lets no quote text, price or share id into the output", () => {
    share(later, ownQuote());
    usage(later, "extract");
    reading(later, { quote_total: 7654321, items: [{ source_text: "Inverter from Mama Ngozi" }] });
    expect(JSON.stringify(countUsage(db, runs, catalog))).not.toMatch(/Ngozi|987654|7654321|secret/);
  });
});

describe("the copy it counts on", () => {
  it("rejects a wrong path without creating a file, and counts a real file", async () => {
    const dir = mkdtempSync(join(tmpdir(), "usage-test-"));
    try {
      const missing = join(dir, "none.db");
      await expect(withCopy(missing, () => 0)).rejects.toThrow("No database");
      expect(existsSync(missing)).toBe(false);
      const file = join(dir, "live.db");
      const live = openDb(file);
      live.prepare("INSERT INTO day_salt (day, salt) VALUES ('2030-01-01', 's')").run();
      const n = await withCopy(file, (copy) => {
        expect(copy.name).not.toBe(file);
        expect(copy.readonly).toBe(true);
        return (copy.prepare("SELECT COUNT(*) AS n FROM day_salt").get() as { n: number }).n;
      });
      live.close();
      expect(n).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("data/own-runs.json", () => {
  it("has windows in order that do not overlap, each with a reason", () => {
    let last = 0;
    for (const run of loadOwnRuns()) {
      expect(run.from).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
      expect(Date.parse(run.from)).toBeGreaterThan(last);
      expect(Date.parse(run.to)).toBeGreaterThan(Date.parse(run.from));
      expect(run.what.trim()).not.toBe("");
      last = Date.parse(run.to);
    }
  });
});

describe("the reply asking people to try it", () => {
  const post = readFileSync(join(__dirname, "../docs/launch/invite.md"), "utf8").split("## X reply")[1]!.match(/```text\n([\s\S]*?)\n```/)![1]!;

  it("fits 280 with the link in full and is not a second entry post", () => {
    expect(post.replace(/\r?\n/g, "\r\n").length).toBeLessThanOrEqual(280);
    expect(post).not.toContain("#zurahack");
    expect(post).toContain("fitcarry.sasateguh.com");
  });

  it("asks a Pidgin speaker to read the Pidgin page", () => {
    expect(post).toMatch(/Speak Pidgin\?/);
  });
});

describe("the Zura Discord message", () => {
  const text = readFileSync(join(__dirname, "../docs/launch/invite.md"), "utf8").split("## Zura Discord message")[1]!.match(/```text\n([\s\S]*?)\n```/)![1]!;
  const lines = text.split("\n");

  it("follows the organisers' #project-showcase format: Project name, What it does, Link", () => {
    expect(lines[0]).toBe("Project name: FitCarry");
    expect(lines[1]).toMatch(/^What it does: .{20,}/);
    expect(lines[2]).toBe("Link: https://fitcarry.sasateguh.com");
    expect(lines[3]).toBe("");
  });

  it("asks speakers of all four beta languages in at most two short lines after the link", () => {
    const extra = lines.slice(4).filter((l) => l.trim());
    expect(extra.length).toBeGreaterThan(0);
    expect(extra.length).toBeLessThanOrEqual(2);
    for (const lang of ["Pidgin", "Hausa", "Yoruba", "Igbo"]) expect(extra.join(" ")).toContain(lang);
  });

  it("is short and points at the live site only: no repo link, hashtag or mention", () => {
    expect(text.length).toBeLessThanOrEqual(600);
    expect(text).not.toMatch(/github|gitlab|discord\.gg|#|@/i);
    expect(text.match(/\b(?:[a-z0-9-]+\.)+(?:com|org|net|io|app|dev|my|ng)\b/gi)).toEqual(["fitcarry.sasateguh.com"]);
  });
});

describe("the Zura WhatsApp community message", () => {
  const text = readFileSync(join(__dirname, "../docs/launch/invite.md"), "utf8").split("## Zura WhatsApp community message")[1]!.match(/```text\n([\s\S]*?)\n```/)![1]!;

  it("is short, points at the live site, not the private repo, and asks for a real quote", () => {
    expect(text.length).toBeLessThanOrEqual(400);
    expect(text).toContain("fitcarry.sasateguh.com");
    expect(text).not.toMatch(/github\.com/i);
    expect(text).toContain("Zura Hack");
    expect(text).toMatch(/real quote/);
  });
});
