// The made-up sample quotes: each file loads, names things the form knows, and the engine gives the verdict the file
// promises. Expected verdicts come from the sample files themselves, so editing a sample means updating its verdict too.
import { describe, expect, it } from "vitest";
import checkConfig from "@config/check.json";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { loadCatalog, readSamples } from "@/check/load-catalog";
import { isBlankItem, readyForResult, toEngineInput } from "@/check/draft";
import { asSample, sampleDraft } from "@/check/samples";
import { runCheck } from "@/engine";

const catalog = loadCatalog();
const messages = { en, ms } as Record<string, { samples: Record<string, { title?: string }> }>;

describe("sample quotes", () => {
  it("loads every sample config/check.json lists, in that order", () => {
    expect(catalog.samples.map((s) => s.id)).toEqual(checkConfig.samples);
    expect(catalog.samples.length).toBeGreaterThan(0);
  });

  it("offers one sample for each verdict", () => {
    expect(new Set(catalog.samples.map((s) => s.verdict))).toEqual(new Set(["looks_right", "check_before_you_pay", "dont_pay_yet"]));
  });

  for (const id of checkConfig.samples) {
    describe(id, () => {
      const sample = catalog.samples.find((s) => s.id === id)!;

      it("is marked made-up and only names known cities, appliances and parts", () => {
        expect(sample.madeUp).toBe(true);
        expect(catalog.cities.some((c) => c.id === sample.cityId)).toBe(true);
        for (const l of sample.loads) expect(catalog.appliances.some((a) => a.id === l.id), l.id).toBe(true);
        for (const i of sample.items.filter((x) => x.category === "protection")) expect(catalog.protectionKinds).toContain(i.kind);
        for (const i of sample.items.filter((x) => x.category === "battery")) expect(catalog.chemistries).toContain(i.chemistry);
      });

      it("has button text in every language", () => {
        for (const [lang, m] of Object.entries(messages)) expect(m.samples[id]?.title, lang).toBeTruthy();
      });

      it("prints a total that matches its lines", () => {
        const sum = sample.items.reduce((s, i) => s + (i.unitPrice ?? 0) * (i.qty ?? 0), 0);
        expect(sample.quoteTotal).toBe(sum);
      });

      it("opens on a full form and gives the verdict it promises", () => {
        const draft = sampleDraft(sample);
        expect(draft.sampleId).toBe(id);
        expect(readyForResult(draft)).toBe(true);
        expect(draft.items.some(isBlankItem)).toBe(false);
        expect(new Set(draft.items.map((i) => i.key)).size).toBe(draft.items.length);
        expect(runCheck(toEngineInput(draft, catalog)).verdict).toBe(sample.verdict);
      });
    });
  }
});

describe("sample file checks", () => {
  it("skips a missing file instead of failing the page", () => {
    expect(readSamples(["no-such-sample"])).toEqual([]);
  });

  it("rejects files that are not marked made-up or name the wrong id", () => {
    const good = catalog.samples[0]!;
    expect(asSample({ ...good, madeUp: false }, good.id)).toBeNull();
    expect(asSample(good, "other")).toBeNull();
    expect(asSample({ ...good, items: [{ category: "rocket" }] }, good.id)).toBeNull();
    expect(asSample(good, good.id)).not.toBeNull();
  });
});
