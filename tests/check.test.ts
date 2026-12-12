import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultRules, runCheck, type EngineInput } from "@/engine";
import { appliances, buildCatalog, type Catalog } from "@/check/catalog";
import { emptyDraft, emptyItem, isBlankItem, presetLoads, readyForResult, toEngineInput, type Draft } from "@/check/draft";
import { CARD_ORDER, cardViews, isShown, displayParams, leadCard, questionTexts, worst } from "@/check/present";
import { translate } from "@/i18n/translate";
import presets from "@config/presets.json";
import cities from "@data/cities.json";

// The hand-entry flow: form answers → engine input → the eight result cards. Fixtures are frozen here, so the tests
// check shapes and wiring, not catalogue values someone may later edit in data/.

const FIXED_PSH = [4.92, 4.79, 4.98, 5.03, 4.68, 3.95, 3.82, 4.11, 4.2, 4.65, 5.02, 4.96];
const catalog: Catalog = buildCatalog(() => FIXED_PSH, cities.cities[0]!.id);
const goldenDir = new URL("./golden/", import.meta.url);
const goldens = readdirSync(goldenDir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(new URL(f, goldenDir), "utf8")) as { name: string; input: EngineInput });

describe("catalog", () => {
  it("offers every city that has twelve months of sunshine, sorted by name", () => {
    expect(catalog.cities).toHaveLength(cities.cities.length);
    const names = catalog.cities.map((c) => c.name);
    expect([...names].sort((a, b) => a.localeCompare(b))).toEqual(names);
  });

  it("drops a city whose sunshine file is missing", () => {
    const partial = buildCatalog((id) => (id === cities.cities[0]!.id ? null : FIXED_PSH), "nowhere");
    expect(partial.cities).toHaveLength(cities.cities.length - 1);
    expect(partial.defaultCityId).toBe(partial.cities[0]!.id);
  });

  it("names every appliance group, chemistry and protection item in both languages", () => {
    for (const locale of ["en", "ms"] as const) {
      for (const g of catalog.groups) expect(translate(locale, `group.${g}`)).not.toBe(`group.${g}`);
      for (const c of catalog.chemistries) expect(translate(locale, `chemistry.${c}`)).not.toBe(`chemistry.${c}`);
      for (const k of catalog.protectionKinds) expect(translate(locale, `protection.${k}`)).not.toBe(`protection.${k}`);
      for (const a of appliances) expect(translate(locale, `appliance.${a.id}`)).not.toBe(`appliance.${a.id}`);
    }
  });
});

describe("draft → engine input", () => {
  it("leaves out untouched main-part lines but keeps protection lines", () => {
    const draft = emptyDraft(catalog);
    expect(draft.items.every(isBlankItem)).toBe(true);
    expect(isBlankItem(emptyItem("protection"))).toBe(false);
    expect(toEngineInput(draft, catalog).items).toHaveLength(0);
    expect(readyForResult(draft)).toBe(false);
  });

  it("fills appliances from a preset with the preset's counts and hours", () => {
    const preset = presets.presets[0]!;
    const loads = presetLoads(catalog, preset.id);
    expect(loads.map((l) => [l.id, l.qty, l.dayHours, l.nightHours])).toEqual(
      preset.loads.map((l) => [l.id, l.qty, l.dayHours, l.nightHours]),
    );
    expect(presetLoads(catalog, "no-such-preset")).toEqual([]);
  });

  it("turns a hand-entered quote into the same engine input the golden case uses", () => {
    const draft: Draft = {
      ...emptyDraft(catalog),
      items: [
        { ...emptyItem("inverter"), qty: 1, kva: 5, watts: 4000, systemVolts: 48 },
        { ...emptyItem("battery"), qty: 2, volts: 12, ah: 200, chemistry: "tubular" },
        { ...emptyItem("panel"), qty: 2, watts: 550 },
      ],
      loads: [{ id: "x-heater", qty: 1, dayHours: 2, nightHours: 6, other: { name: "Heater", watts: 300 } }],
      fuel: { mode: "generator", generatorKva: 3.5, hoursPerDay: 6 },
    };
    const input = toEngineInput(draft, catalog);
    expect(input.items.map((i) => i.category)).toEqual(["inverter", "battery", "panel"]);
    expect(input.loads[0]).toMatchObject({ watts: 300, duty: 1, class: "continuous", motor: false, nightHours: 6 });
    expect(input.psh).toEqual(FIXED_PSH);
    expect(input.fuel).toMatchObject({ generatorKva: 3.5, hoursPerDay: 6, nairaPerLitre: catalog.petrol.nairaPerLitre });
    expect(readyForResult(draft)).toBe(true);
    expect(runCheck(input).verdict).toBe("dont_pay_yet");
  });

  it("skips an empty weekly spend and appliance rows set to zero", () => {
    const draft: Draft = { ...emptyDraft(catalog), loads: [{ id: appliances[0]!.id, qty: 0, dayHours: 1, nightHours: 1 }] };
    const input = toEngineInput(draft, catalog);
    expect(input.fuel).toBeNull();
    expect(input.loads).toHaveLength(0);
  });
});

describe("result cards", () => {
  it("show eight cards in the spec's order", () => {
    expect(CARD_ORDER).toEqual(["carry", "surge", "nightBattery", "panels", "voltage", "safety", "payback", "priceCheck"]);
  });

  it("take the worst status of their checks", () => {
    expect(worst(["pass", "question", "na"])).toBe("question");
    expect(worst(["warn", "fail"])).toBe("fail");
    expect(worst([])).toBe("na");
  });

  it.each(["en", "ms"] as const)("have a sentence for every reason any golden case produces (%s)", (locale) => {
    for (const g of goldens) {
      const result = runCheck(g.input);
      const cards = cardViews(locale, result);
      for (const card of cards) {
        for (const text of [card.text, ...card.notes.map((n) => n.text)]) {
          expect(text, `${g.name} ${card.id}`).not.toBe(translate(locale, "result.reason.fallback"));
          expect(text, `${g.name} ${card.id}`).not.toMatch(/[{}]|\bundefined\b|NaN/);
        }
      }
      for (const q of questionTexts(locale, result)) expect(q, g.name).not.toMatch(/[{}]|questions\.|NaN/);
      expect(leadCard(cards)).toBeDefined();
    }
  });

  describe("price check card", () => {
    const golden = (name: string) => goldens.find((g) => g.name === name)!;
    const ids = (input: EngineInput, rules = defaultRules) => cardViews("en", runCheck(input, rules), rules).map((c) => c.id);

    it("is left out when no part has a dated price band", () => {
      const withoutBands = goldens.find((g) => !g.input.priceBands)!;
      expect(ids(withoutBands.input)).not.toContain("priceCheck");
      expect(ids(withoutBands.input)).toHaveLength(CARD_ORDER.length - 1);
    });

    it("is left out when the bands have too few sources", () => {
      const thin = golden("price-band-too-few-sources");
      expect(runCheck(thin.input).checks.priceCheck.reason).toBe("metrics_only");
      expect(ids(thin.input)).not.toContain("priceCheck");
    });

    it("is shown when a part was compared with a band", () => {
      const above = golden("price-band-above");
      expect(ids(above.input)).toContain("priceCheck");
      expect(isShown("priceCheck", runCheck(above.input))).toBe(true);
    });

    it("comes back when the rules file says to show it without bands", () => {
      const thin = golden("price-band-too-few-sources");
      const rules = { ...defaultRules, priceCheck: { ...defaultRules.priceCheck, showWithoutBands: true } };
      expect(ids(thin.input, rules)).toContain("priceCheck");
    });

    it("never hides another card", () => {
      for (const g of goldens) {
        const result = runCheck(g.input);
        for (const id of CARD_ORDER.filter((c) => c !== "priceCheck")) expect(isShown(id, result), `${g.name} ${id}`).toBe(true);
      }
    });
  });

  it("round numbers by kind and name listed items", () => {
    const shown = displayParams("en", { peakWatts: 1530.4, nightKwh: 5.0412, meanCoverage: 0.4321, missingKey: ["spd"] });
    expect(shown).toEqual({ peakWatts: 1530, nightKwh: 5, meanCoverage: 43, missingKey: [translate("en", "protection.spd")] });
  });
});
