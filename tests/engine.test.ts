import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultRules, QUESTION_KEYS, runCheck, type EngineInput, type Rules } from "@/engine";
import { formatMessage } from "@/i18n/format";
import { translate } from "@/i18n/translate";

const dir = new URL("./golden/", import.meta.url);
const inputs: EngineInput[] = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => (JSON.parse(readFileSync(new URL(f, dir), "utf8")) as { input: EngineInput }).input);
const caseA = JSON.parse(readFileSync(new URL("a-dont-pay-yet.json", dir), "utf8")).input as EngineInput;

describe("installer questions", () => {
  it("has an English and a Malay template for every key the engine can emit", () => {
    for (const key of QUESTION_KEYS) {
      expect(translate("en", key), key).not.toBe(key);
      expect(translate("ms", key), key).not.toBe(key);
    }
  });

  it("only emits keys from the declared list", () => {
    for (const input of inputs)
      for (const q of runCheck(input).questions) expect(QUESTION_KEYS, q.key).toContain(q.key);
  });

  it("fills every placeholder of every emitted question", () => {
    for (const input of inputs)
      for (const q of runCheck(input).questions)
        for (const locale of ["en", "ms"] as const) expect(formatMessage(locale, q.key, q.params), q.key).not.toMatch(/\{\w+\}/);
  });

  it("writes the wiring question with the quote's own numbers", () => {
    const q = runCheck(caseA).questions.find((x) => x.key === "questions.voltage.qty_not_multiple");
    expect(q).toBeDefined();
    const text = formatMessage("en", q!.key, q!.params);
    expect(text).toContain("2 × 12 V");
    expect(text).toContain("48 V");
  });
});

describe("engine purity and configuration", () => {
  it("returns the same result for the same input and does not change its input", () => {
    const copy = structuredClone(caseA);
    expect(runCheck(caseA)).toEqual(runCheck(caseA));
    expect(caseA).toEqual(copy);
  });

  it("reads thresholds from the rules it is given, not from constants", () => {
    const strict: Rules = structuredClone(defaultRules);
    strict.checks.carry.pass = 3;
    expect(runCheck(caseA).checks.carry.status).toBe("pass");
    expect(runCheck(caseA, strict).checks.carry.status).toBe("tight");
  });

  it("uses the configured night window when the buyer leaves it empty", () => {
    const rules: Rules = structuredClone(defaultRules);
    const a = runCheck({ ...caseA, nightHours: null }, rules);
    expect(a.checks.nightBattery.values.nightHours).toBe(rules.inputs.nightHoursDefault);
  });

  it("estimates payback from weekly fuel spend and the quote total", () => {
    const p = runCheck(caseA).checks.payback.values;
    expect(p.generatorMonthly).toBeCloseTo(40000 * defaultRules.payback.weeksPerMonth, 6);
    expect(p.total).toBe(1_800_000);
    expect(typeof p.months).toBe("number");
    // Tubular batteries are replaced once inside five years.
    expect(p.batteryReplacements).toBe(1);
    expect(p.solarHorizon).toBe(1_800_000 + 760_000);
  });
});
