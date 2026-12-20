// The hero's sample run (docs/DECISIONS.md D21): what the phone plays is the engine's own result for the hero sample,
// the same one /check?sample=<id> renders. Expected values are worked out here from the same data, so a data refresh
// does not break the test; only the shape and the agreement are fixed.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import landing from "@config/landing.json";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { loadCatalog } from "@/check/load-catalog";
import { sampleDraft } from "@/check/samples";
import { toEngineInput } from "@/check/draft";
import { cardViews, leadCard, verdictTone } from "@/check/present";
import { runCheck } from "@/engine";
import { formatMessage } from "@/i18n/format";
import { heroTryView } from "@/components/landing/hero-try";

const catalog = loadCatalog();

describe("hero sample run", () => {
  const sample = catalog.samples.find((s) => s.id === landing.heroSample);

  it("plays a sample that exists, with a step time for the lines and for the totals", () => {
    expect(sample).toBeDefined();
    expect(landing.heroTry.stepMs).toHaveLength(2);
    for (const ms of landing.heroTry.stepMs) expect(ms).toBeGreaterThan(0);
    expect(landing.heroTry.staggerMs).toBeGreaterThanOrEqual(0);
  });

  for (const locale of ["en", "ms", "pcm"] as const)
    it(`shows the engine's verdict and first check for the hero sample: ${locale}`, () => {
      const view = heroTryView(catalog, locale, landing.heroSample);
      const result = runCheck(toEngineInput(sampleDraft(sample!), catalog));
      expect(view).not.toBeNull();
      expect(view!.verdict).toBe(formatMessage(locale, `verdict.${result.verdict}`));
      expect(view!.tone).toBe(verdictTone[result.verdict]);
      expect(view!.card).toEqual(leadCard(cardViews(locale, result)));
      expect(view!.lines).toHaveLength(sample!.items.length);
      expect(view!.totals).toHaveLength(3);
      for (const x of [...view!.totals, ...view!.lines.map((l) => ({ label: l.name, value: l.spec }))])
        expect(`${x.label} ${x.value}`).not.toMatch(/\{\w+\}|landing\.try/);
      // The run starts from the props alone: nothing in it is a function, so it crosses from server to client as is.
      expect(JSON.parse(JSON.stringify(view))).toEqual(view);
    });

  it("returns nothing for a sample that does not exist, so the hero keeps its plain link", () => {
    expect(heroTryView(catalog, "en", "no-such-sample")).toBeNull();
  });

  it("has every label in English and Malay", () => {
    const keys = (o: object, p = ""): string[] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
    expect(keys(ms.landing.try).sort()).toEqual(keys(en.landing.try).sort());
  });

  it("keeps the hero link to the full check and marks only the hero's button for the run", () => {
    const page = readFileSync(join(__dirname, "../src/app/page.tsx"), "utf8");
    expect(page).toMatch(/href=\{sampleHref\}/);
    expect(page).toContain("actionsFor(true)");
    expect(page).toContain("actionsFor(false)");
    const run = readFileSync(join(__dirname, "../src/components/landing/HeroTry.tsx"), "utf8");
    // No request and no AI from the phone: the result arrives as a prop.
    expect(run).not.toMatch(/fetch\(|\/api\//);
  });
});
