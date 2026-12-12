import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runCheck, type CheckId, type EngineInput, type EngineResult } from "@/engine";

// Golden cases: one JSON file per case, loads and sunshine carried inside the fixture so data updates cannot move the maths.
// "numbers" come from an independent hand calculation (docs/ENGINE.md); "specNumbers" are the figures printed in the spec,
// compared at the precision they were printed with.

type Num = [value: number, digits: number];
interface Golden {
  name: string;
  note: string;
  input: EngineInput;
  expect: {
    verdict: EngineResult["verdict"];
    checks: Partial<Record<CheckId, { status: string; reason?: string }>>;
    numbers: Record<string, Num>;
    specNumbers?: Record<string, Num>;
    fix?: {
      inverter?: { kva: number } | null;
      panels?: { add: number; total: number } | null;
      battery?: {
        sameTypeTotal?: number | null;
        sameTypeAdd?: number;
        series?: number;
        lifepo4Total?: number;
        lifepo4Volts?: number;
      } | null;
    };
    questions?: string[];
  };
}

const dir = new URL("./golden/", import.meta.url);
const cases: Golden[] = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as Golden);

function pick(result: EngineResult, path: string): unknown {
  return path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], result);
}

function closeTo(actual: unknown, [value, digits]: Num, label: string) {
  expect(typeof actual, label).toBe("number");
  // Half a unit in the last printed digit, plus floating-point slack.
  expect(Math.abs((actual as number) - value), label).toBeLessThanOrEqual(0.5 * 10 ** -digits + 1e-9);
}

describe("golden cases", () => {
  it("has at least 30 cases", () => {
    expect(cases.length).toBeGreaterThanOrEqual(30);
  });

  for (const g of cases) {
    describe(g.name, () => {
      const result = runCheck(g.input);

      it("gives the expected verdict", () => {
        expect(result.verdict).toBe(g.expect.verdict);
      });

      it("gives the expected status per check", () => {
        for (const [id, want] of Object.entries(g.expect.checks)) {
          const got = result.checks[id as CheckId];
          expect(got.status, id).toBe(want.status);
          if (want.reason) expect(got.reason, id).toBe(want.reason);
        }
      });

      it("matches the hand calculation", () => {
        for (const [path, want] of Object.entries(g.expect.numbers)) closeTo(pick(result, path), want, path);
      });

      if (g.expect.specNumbers) {
        it("matches the figures printed in the spec", () => {
          for (const [path, want] of Object.entries(g.expect.specNumbers ?? {})) closeTo(pick(result, path), want, path);
        });
      }

      const fix = g.expect.fix;
      if (fix) {
        it("suggests the expected fix", () => {
          if ("inverter" in fix) {
            if (fix.inverter === null) expect(result.fix.inverter).toBeNull();
            else expect(result.fix.inverter?.kva).toBe(fix.inverter?.kva);
          }
          if ("panels" in fix) {
            if (fix.panels === null) expect(result.fix.panels).toBeNull();
            else expect(result.fix.panels).toMatchObject({ add: fix.panels?.add, total: fix.panels?.total });
          }
          if ("battery" in fix) {
            const want = fix.battery;
            if (want === null || want === undefined) expect(result.fix.battery).toBeNull();
            else {
              const got = result.fix.battery;
              expect(got).not.toBeNull();
              if (want.sameTypeTotal === null) expect(got?.sameType).toBeNull();
              else if (want.sameTypeTotal !== undefined) {
                expect(got?.sameType?.unitsTotal).toBe(want.sameTypeTotal);
                if (want.sameTypeAdd !== undefined) expect(got?.sameType?.unitsAdd).toBe(want.sameTypeAdd);
                if (want.series !== undefined) expect(got?.sameType?.series).toBe(want.series);
              }
              if (want.lifepo4Total !== undefined) expect(got?.lifepo4?.unitsTotal).toBe(want.lifepo4Total);
              if (want.lifepo4Volts !== undefined) expect(got?.lifepo4?.volts).toBe(want.lifepo4Volts);
            }
          }
        });
      }

      if (g.expect.questions) {
        it("asks the expected installer questions", () => {
          expect(result.questions.map((q) => q.key)).toEqual(g.expect.questions);
        });
      }
    });
  }
});
