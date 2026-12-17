import { nightBattery, voltage } from "./checks/battery";
import { safety, warranty } from "./checks/items";
import { coverage, payback, priceCheck } from "./checks/money";
import { monthlyPv, mppt, panelRatio, panelsWorstMonth } from "./checks/panels";
import { carry, surge } from "./checks/power";
import { buildContext } from "./context";
import { suggestFix } from "./fix";
import { defaultRules, type Rules } from "./rules";
import type { CheckId, CheckResult, EngineInput, EngineResult, Question, Status, Verdict } from "./types";

export type * from "./types";
export { defaultRules, type Rules } from "./rules";
export { quoteTotal } from "./system";

const ASKS: Status[] = ["tight", "warn", "check", "fail", "question"];

/** Worst severity wins: any fail → don't pay yet; tight, warn or check → check before you pay. */
export function overallVerdict(checks: Record<CheckId, CheckResult>): Verdict {
  const statuses = Object.values(checks).map((c) => c.status);
  if (statuses.includes("fail")) return "dont_pay_yet";
  if (statuses.some((s) => s === "tight" || s === "warn" || s === "check")) return "check_before_you_pay";
  return "looks_right";
}

/** Installer questions: one message key per check that did not pass, with the check's numbers to fill in. */
export function installerQuestions(checks: Record<CheckId, CheckResult>, heavy: string[], rules: Rules): Question[] {
  const out: Question[] = [];
  for (const [id, c] of Object.entries(checks) as [CheckId, CheckResult][]) {
    if (!ASKS.includes(c.status)) continue;
    out.push({ key: `questions.${id}.${c.reason}`, params: c.values });
    const other = c.values.missingOther;
    if (id === "safety" && c.reason === "missing_key" && Array.isArray(other) && other.length)
      out.push({ key: "questions.safety.missing_other", params: c.values });
  }
  if (heavy.length >= rules.checks.carry.askWhenHeavyLoadsAtLeast)
    out.push({ key: "questions.carry.one_heavy_at_a_time", params: { loads: heavy } });
  return out;
}

/** Runs every check on a confirmed quote. Pure: same input and rules, same result. */
export function runCheck(input: EngineInput, rules: Rules = defaultRules): EngineResult {
  const ctx = buildContext(input, rules);
  const carryResult = carry(ctx);
  const battery = nightBattery(ctx);
  const checks: Record<CheckId, CheckResult> = {
    carry: carryResult,
    surge: surge(ctx),
    nightBattery: battery,
    panelsWorstMonth: panelsWorstMonth(ctx),
    panelRatio: panelRatio(ctx),
    voltage: voltage(ctx),
    mppt: mppt(ctx),
    safety: safety(ctx),
    warranty: warranty(ctx),
    payback: { status: "na", reason: "pending", values: {} },
    priceCheck: priceCheck(ctx),
  };
  const pv = monthlyPv(ctx);
  const batteryRatio =
    battery.status === "na" ? 1 : typeof battery.values.ratio === "number" ? battery.values.ratio : 0;
  const cover = coverage(pv, ctx, batteryRatio);
  checks.payback = payback(ctx, cover);
  return {
    verdict: overallVerdict(checks),
    checks,
    fix: suggestFix(ctx, checks),
    questions: installerQuestions(checks, ctx.heavy, rules),
    energy: { peakWatts: ctx.peak, surgeWatts: ctx.surge, nightKwh: ctx.nightKwh, dayKwh: ctx.dayKwh, needKwh: ctx.needKwh, roundTrip: ctx.battery.roundTrip },
    monthly: { pvKwh: pv, coverage: cover },
  };
}

/** Every installer-question key the engine can emit; the message catalogs must define each one. */
export const QUESTION_KEYS: string[] = [
  "carry.missing",
  "carry.quantity_unknown",
  "carry.no_rating",
  "carry.low_margin",
  "carry.too_small",
  "carry.one_heavy_at_a_time",
  "surge.too_high",
  "surge.near_limit",
  "nightBattery.missing",
  "nightBattery.quantity_unknown",
  "nightBattery.no_rating",
  "nightBattery.short",
  "panelsWorstMonth.missing",
  "panelsWorstMonth.quantity_unknown",
  "panelsWorstMonth.no_rating",
  "panelsWorstMonth.short",
  "panelsWorstMonth.short_grid",
  "panelRatio.low",
  "voltage.quantity_unknown",
  "voltage.no_voltage",
  "voltage.mixed_voltage",
  "voltage.not_whole_series",
  "voltage.qty_not_multiple",
  "voltage.mixed_battery",
  "mppt.no_data",
  "mppt.over_limit",
  "safety.missing_key",
  "safety.missing_other",
  "warranty.missing",
  "priceCheck.above_band",
  "priceCheck.below_band",
].map((k) => `questions.${k}`);
