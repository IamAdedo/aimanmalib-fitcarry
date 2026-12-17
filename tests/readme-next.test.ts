// Both READMEs say what comes next and that this is a solo build. The plans have to stay plans: the languages named are
// the ones the site still marks as beta, and every beta language with a Listen clip is named for a native speaker to check.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import site from "../config/site.json";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const headings = (text: string) => text.split("\n").filter((l) => l.startsWith("## "));
const section = (text: string, heading: string) => text.split(`\n${heading}\n`)[1]?.split("\n## ")[0] ?? "";
const bullets = (text: string) => text.split("\n").filter((l) => l.startsWith("- "));
const names: Record<string, string> = { pcm: "Pidgin", ha: "Hausa", yo: "Yoruba", ig: "Igbo" };

const readmes = [
  { file: "README.md", next: "## What's next", credits: "## Credits", solo: "Built solo by Aiman during Zura Hack (7 to 20 Dec 2026). The repo was created on 9 Dec." },
  { file: "README.ms.md", next: "## Apa seterusnya", credits: "## Kredit", solo: "Dibina seorang diri oleh Aiman semasa Zura Hack (7 hingga 20 Dis 2026). Repo dicipta pada 9 Dis." },
];

describe.each(readmes)("$file", ({ file, next, credits, solo }) => {
  const text = read(file);
  const plans = bullets(section(text, next));

  it("has the what's-next section once, above the credits", () => {
    const all = headings(text);
    expect(all.filter((h) => h === next)).toHaveLength(1);
    expect(all.indexOf(next)).toBeLessThan(all.indexOf(credits));
    expect(plans).toHaveLength(2);
  });

  it("names the installers' cities and every language that is still beta", () => {
    expect(plans[0]).toMatch(/Lagos (and|dan) Abuja/);
    for (const locale of site.partialLocales) expect(plans[1]).toContain(names[locale]);
  });

  it("says it is a solo build, in the first 25 lines", () => {
    expect(text.split("\n").slice(0, 25).join("\n")).toContain(solo);
  });
});

describe("what's next is still ahead", () => {
  it("asks native speakers to check every beta language that has a Listen clip", () => {
    const clips = JSON.parse(read("config/audio.json")).clips as { locale: string }[];
    const beta = [...new Set(clips.map((c) => c.locale))].filter((l) => site.partialLocales.includes(l));
    expect(beta.length).toBeGreaterThan(0);
    for (const { file, next } of readmes) {
      const plan = bullets(section(read(file), next))[1] ?? "";
      expect(plan, file).toMatch(/Listen clips?|klip Listen/);
      for (const locale of beta) expect(plan, file).toContain(names[locale]);
    }
  });
});
