import { dailyEnergy, heavyLoadIds, peakWatts, surgeWatts } from "./loads";
import type { Rules } from "./rules";
import {
  quoteTotal,
  summariseBattery,
  summariseInverter,
  summarisePanels,
  type BatterySummary,
  type InverterSummary,
  type PanelSummary,
} from "./system";
import type { CheckResult, EngineInput } from "./types";

/** Everything the checks share, computed once. */
export interface Context {
  input: EngineInput;
  rules: Rules;
  nightHours: number;
  inverter: InverterSummary;
  battery: BatterySummary;
  panels: PanelSummary;
  peak: number;
  surge: number;
  heavy: string[];
  nightKwh: number;
  dayKwh: number;
  /** Daily energy the panels must make: day use plus night use pushed through the battery. */
  needKwh: number;
  total: number | null;
}

export function buildContext(input: EngineInput, rules: Rules): Context {
  const nightHours = input.nightHours ?? rules.inputs.nightHoursDefault;
  const inverter = summariseInverter(input.items, rules);
  const battery = summariseBattery(input.items, rules);
  const panels = summarisePanels(input.items);
  const peak = peakWatts(input.loads);
  const { day, night } = dailyEnergy(input.loads, inverter.idleWatts, nightHours);
  return {
    input,
    rules,
    nightHours,
    inverter,
    battery,
    panels,
    peak,
    surge: surgeWatts(input.loads, peak),
    heavy: heavyLoadIds(input.loads),
    nightKwh: night,
    dayKwh: day,
    needKwh: day + night / battery.roundTrip,
    total: quoteTotal(input.items, input.quoteTotal),
  };
}

export const result = (status: CheckResult["status"], reason: string, values: CheckResult["values"] = {}): CheckResult => ({
  status,
  reason,
  values,
});

/** Grades a ratio against pass/tight thresholds ("pass at or above"). */
export function grade(ratio: number, pass: number, tight: number): "pass" | "tight" | "fail" {
  if (ratio >= pass) return "pass";
  if (ratio >= tight) return "tight";
  return "fail";
}
