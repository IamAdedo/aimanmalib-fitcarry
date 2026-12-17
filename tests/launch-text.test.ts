// The submission texts in docs/launch/ quote numbers from the product. These tests rerun the engine on the sample
// quote the write-up describes and fail when a quoted number no longer matches, and they hold the form limits.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadCatalog } from "@/check/load-catalog";
import { toEngineInput } from "@/check/draft";
import { sampleDraft } from "@/check/samples";
import { runCheck } from "@/engine";
import site from "../config/site.json";
import en from "../messages/en.json";
import readerDocs from "../eval/extract/docs/manifest.json";
import { loadRealQuotes, realQuoteDraft } from "./support/real-quotes";

const root = join(__dirname, "..");
const launch = (name: string) => readFileSync(join(root, "docs/launch", name), "utf8");
const naira = (n: number) => Math.round(n).toLocaleString("en-US");
const one = (n: number) => n.toFixed(1);
const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const word = (n: number) => words[n] ?? String(n);
const ordinal = (n: number) => ["zeroth", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"][n] ?? `${n}th`;
const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1);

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
  const example = text.split("Example (made-up quote on the live site)")[1]?.split("\n\n")[0] ?? "";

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
    expect(text).toContain(`the ${catalog.cities.length - 1} state capitals and Abuja`);
  });
});

describe("write-up claims match the repo", () => {
  const catalog = loadCatalog();
  const text = launch("description.md");
  const sample = catalog.samples.find((s) => s.id === "a")!;

  it("counts the checks the engine runs", () => {
    const checks = Object.keys(runCheck(toEngineInput(sampleDraft(sample), catalog)).checks).length;
    expect(text).toContain(`up to ${checks} checks with their numbers`);
  });

  const quotes = loadRealQuotes();
  const answers = quotes.map((q) => runCheck(toEngineInput(realQuoteDraft(q, q.items, q.quoteTotal), catalog)));
  const dontPay = answers.filter((r) => r.verdict === "dont_pay_yet");

  it("gives the verdicts of the public quotes as the engine answers them, and where they were posted", () => {
    const at = (site: string) => word(quotes.filter((q) => q.source.site === site).length);
    expect(text).toContain(`I typed in ${word(quotes.length)} home solar quotes posted in public in Nigeria (${at("Nairaland")} on Nairaland, ${at("Installer's website")} on an installer's website)`);
    expect(text).toContain(`${cap(word(dontPay.length))} came back ${en.verdict.dont_pay_yet}`);
    const rest = answers.filter((r) => r.verdict !== "dont_pay_yet");
    expect(rest).toHaveLength(1);
    expect(text).toContain(`The ${ordinal(quotes.length)} was ${en.verdict[rest[0]!.verdict]}.`);
  });

  it("gives a night battery or July panels that fall short as the reason for every Don't pay yet", () => {
    for (const r of dontPay) expect([r.checks.nightBattery.status, r.checks.panelsWorstMonth.status]).toContain("fail");
  });

  it("gives the same public-quote count and verdict in the X post", () => {
    const post = section(launch("x-post.md"), "## X post");
    expect(post).toContain(`I checked ${word(quotes.length)} solar quotes people posted in public in Nigeria. ${cap(word(dontPay.length))} came back ${en.verdict.dont_pay_yet}.`);
  });

  it("gives the same public-quote count and verdict in the Discord showcase message, in the organisers' format", () => {
    const msg = section(launch("discord-showcase.md"), "## Discord showcase message").split("```text\n")[1]?.trim() ?? "";
    const lines = msg.split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(`Project name: ${site.name}`);
    expect(lines[1]).toMatch(/^What it does: /);
    expect(lines[1]).toContain(`I tried it on ${word(quotes.length)} quotes posted in public in Nigeria and ${word(dontPay.length)} came back ${en.verdict.dont_pay_yet}.`);
    expect(lines[2]).toMatch(new RegExp(`^Link: ${site.url.replace(/[.]/g, "\\.")} `));
    expect(msg.length).toBeLessThanOrEqual(2000);
    expect(msg).not.toMatch(/#\w|@\w|github\.com/i);
    expect(msg.match(/https?:\/\/[^\s)]+/g)).toEqual([site.url]);
  });

  it("says what is next, in the same words as the README, which has it right after the honest limits", () => {
    const next = text.split("\nWhat's next\n")[1]?.split("\n\n")[0] ?? "";
    expect(next).not.toBe("");
    const readme = readFileSync(join(root, "README.md"), "utf8");
    const bullets = section(readme, "## What's next").split("\n").map((l) => l.replace(/^- /, "").trim());
    expect(bullets.join(" ")).toBe(next);
    for (const [file, limits, plans] of [["README.md", "## Honest limits", "## What's next"], ["README.ms.md", "## Had yang jujur", "## Apa seterusnya"]] as const) {
      const heads = readFileSync(join(root, file), "utf8").split("\n").filter((l) => l.startsWith("## "));
      expect(heads.indexOf(limits)).toBeGreaterThanOrEqual(0);
      expect(heads.indexOf(plans), file).toBe(heads.indexOf(limits) + 1);
    }
  });

  it("says which languages cover the whole site and which are partial", () => {
    expect(site.locales.filter((l) => !site.partialLocales.includes(l)).sort()).toEqual(["en", "ms"]);
    expect(text).toContain("English and Bahasa Melayu cover the whole site.");
    const names: Record<string, string> = { pcm: "Pidgin", ha: "Hausa", yo: "Yoruba", ig: "Igbo" };
    const part = section(text, "Languages").split("\n\n")[0]!;
    for (const l of site.partialLocales) expect(part).toContain(names[l]);
    expect(part).toContain(`All ${word(site.partialLocales.length)} are beta`);
  });

  it("counts the made-up test quotes the reader is scored on", () => {
    expect(text).toContain(`On ${Object.keys(readerDocs).length} made-up test quotes`);
  });

  it("quotes an Ask question the site offers as a chip", () => {
    const asked = [...text.matchAll(/Ask it "([^"]+)"/g)].map((m) => m[1]);
    expect(asked.length).toBeGreaterThan(0);
    for (const q of asked) expect(Object.values(en.ask.chips)).toContain(q);
  });

  it("credits the Claude API for the reader and Ask under one Credits heading", () => {
    const lines = text.split("\n");
    const headings = lines.flatMap((l, i) => (/^(#+ *)?Credits\s*$/.test(l) ? [i] : []));
    expect(headings).toHaveLength(1);
    const credits = lines[headings[0]! + 1] ?? "";
    expect(credits).toContain("Anthropic Claude API (the quote reader and Ask FitCarry)");
    expect(credits).toContain("Claude Code");
  });

  it("says what to tap first, in the site's own button words, right after the opening paragraph", () => {
    // The judges' description box is short plain text, so the second paragraph tells them where to start.
    const second = text.split("\n\n")[1] ?? "";
    expect(second).toBe(`Try it in two minutes: open the live link, tap ${en.landing.hero.check}, then "${en.check.reader.ours}".`);
  });

  it("names its sources without raw links, which the plain-text box does not make clickable", () => {
    expect(text).not.toMatch(/https?:\/\//);
    for (const source of ["(NBS)", "NASA POWER monthly data", "NBS petrol price data", "NASA POWER API"]) expect(text).toContain(source);
  });

  it("pastes as plain text: no Markdown heading marks in the write-up", () => {
    // The submission form shows the write-up as typed, so a "## Credits" line reached the judges with its hashes.
    expect(text.split("\n").filter((l) => /^#/.test(l))).toEqual([]);
  });
});

describe("submission form limits", () => {
  it("keeps the name, tagline and write-up inside the form limits", () => {
    const tag = launch("tagline.md");
    expect(section(tag, "## Name").length).toBeLessThanOrEqual(60);
    expect(section(tag, "## Tagline").length).toBeLessThanOrEqual(120);
    expect(launch("description.md").length).toBeLessThanOrEqual(4000);
    // Browser forms submit line breaks as CRLF, so the pasted write-up is counted with two characters per break.
    expect(launch("description.md").replace(/\r?\n/g, "\r\n").length).toBeLessThanOrEqual(4000);
  });

  it("keeps the tagline about snapping a quote, the house and paying, with no promise to design a system", () => {
    const line = section(launch("tagline.md"), "## Tagline");
    expect(line).not.toMatch(/type in|design/i);
    expect(line).toMatch(/^Snap a solar quote, say what your house runs/);
    expect(line).toMatch(/before you pay\.$/);
  });

  it("keeps earlier wording out of the sections that are pasted", () => {
    for (const [file, heading] of [["tagline.md", "## Tagline"], ["x-post.md", "## X post"]] as const) {
      const text = launch(file);
      expect(text.trimEnd().split("\n").filter((l) => l.startsWith("## ")).at(-1)).toBe("## Earlier wording (not used)");
      const unused = section(text, "## Earlier wording (not used)");
      expect(unused).not.toBe("");
      expect(section(text, heading)).not.toContain(unused);
    }
  });

  it("keeps the X post under 280 with links counted as 23 and tags the event", () => {
    const post = section(launch("x-post.md"), "## X post");
    const counted = post.replace(/\b[\w.-]+\.(com|ng|org)\S*/g, "x".repeat(23));
    expect(counted.length).toBeLessThanOrEqual(280);
    // The stricter count too: the link in full and two characters per line break, as a web form sends them.
    expect(post.replace(/\r?\n/g, "\r\n").length).toBeLessThanOrEqual(280);
    expect(post).toContain("#zurahack");
    expect(post).toContain("@zura_hack");
  });
});
