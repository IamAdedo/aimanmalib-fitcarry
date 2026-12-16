// The worked example on /how-it-works: one made-up sample run through the engine, then the numbers each sum uses, in the
// order a reader would do them on a calculator. Every figure comes from the engine result, the sample or config/rules.json.
import { runCheck, type EngineResult } from "@/engine";
import { defaultRules as rules } from "@/engine/rules";
import type { Catalog } from "@/check/catalog";
import { toEngineInput } from "@/check/draft";
import { cityOf } from "@/check/result-context";
import { sampleDraft } from "@/check/samples";

export type SumId = "carry" | "nightBattery" | "panels";
export interface WorkedSum {
  id: SumId;
  status: string;
  values: Record<string, number>;
}
export interface Worked {
  result: EngineResult;
  city: string;
  total: number | null;
  sums: WorkedSum[];
}

export function workedExample(catalog: Catalog, sampleId: string): Worked {
  const sample = catalog.samples.find((s) => s.id === sampleId);
  if (!sample) throw new Error(`worked example: no sample ${sampleId}`);
  const draft = sampleDraft(sample);
  const result = runCheck(toEngineInput(draft, catalog));
  const { carry, nightBattery, panelsWorstMonth: panels } = result.checks;
  const num = (values: Record<string, unknown>, key: string): number => {
    const v = values[key];
    if (typeof v !== "number") throw new Error(`worked example: the engine gave no ${key}`);
    return v;
  };
  const battery = sample.items.find((i) => i.category === "battery");
  const chemistry = String(battery?.chemistry ?? "");
  const usableShare = (rules.battery.depthOfDischarge as Record<string, number>)[chemistry];
  if (!usableShare) throw new Error(`worked example: no usable share for ${chemistry}`);
  return {
    result,
    city: cityOf(catalog, draft)?.name ?? "",
    total: draft.quoteTotal,
    sums: [
      { id: "carry", status: carry.status, values: { watts: num(carry.values, "inverterWatts"), peak: num(carry.values, "peakWatts"), ratio: num(carry.values, "ratio"), pass: rules.checks.carry.pass } },
      {
        id: "nightBattery",
        status: nightBattery.status,
        values: {
          nominal: num(nightBattery.values, "nominalKwh"),
          share: usableShare * 100,
          efficiency: rules.inverter.efficiency * 100,
          usable: num(nightBattery.values, "usableKwh"),
          need: num(nightBattery.values, "nightKwh"),
          hours: num(nightBattery.values, "hours"),
          night: num(nightBattery.values, "nightHours"),
        },
      },
      {
        id: "panels",
        status: panels.status,
        values: {
          kwp: num(panels.values, "kwp"),
          sun: num(panels.values, "worstPsh"),
          factor: rules.pv.performanceRatio,
          made: num(panels.values, "pvKwh"),
          need: num(panels.values, "needKwh"),
          percent: num(panels.values, "ratio") * 100,
          month: num(panels.values, "worstMonth"),
        },
      },
    ],
  };
}
