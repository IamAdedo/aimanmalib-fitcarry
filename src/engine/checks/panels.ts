import { grade, result, type Context } from "../context";
import type { CheckResult } from "../types";

/** Daily panel output per month, kWh. */
export function monthlyPv(ctx: Context): number[] {
  const pr = ctx.rules.pv.performanceRatio;
  return ctx.input.psh.map((psh) => ctx.panels.kwp * psh * pr);
}

/** Do the panels refill the day's use plus the night's battery draw, even in the dullest month? */
export function panelsWorstMonth(ctx: Context): CheckResult {
  const { panels, needKwh, rules, input } = ctx;
  if (!panels.present) return result("fail", "missing", { needKwh, ratio: 0 });
  if (!panels.qtyKnown) return result("check", "quantity_unknown", { needKwh });
  if (!panels.rated) return result("check", "no_rating", { needKwh });
  if (needKwh <= 0) return result("na", "no_load");
  const pv = monthlyPv(ctx);
  const worstPsh = Math.min(...input.psh);
  const worstIndex = input.psh.indexOf(worstPsh);
  const ratio = (pv[worstIndex] as number) / needKwh;
  const values = { kwp: panels.kwp, worstMonth: worstIndex + 1, worstPsh, pvKwh: pv[worstIndex] as number, needKwh, ratio };
  const t = rules.checks.panelsWorstMonth;
  const status = grade(ratio, t.pass, t.tight);
  if (status === t.gridDowngrade.from && input.grid === t.gridDowngrade.grid) return result("tight", "short_grid", values);
  return result(status, status === "pass" ? "ok" : "short", values);
}

/** Panel array compared with the inverter size: a very small array usually means a missing line. */
export function panelRatio(ctx: Context): CheckResult {
  const { panels, inverter, rules } = ctx;
  if (!panels.present || !panels.qtyKnown || !panels.rated) return result("na", "no_panels");
  if (!inverter.present || !inverter.qtyKnown || !inverter.rated || inverter.watts <= 0) return result("na", "no_inverter");
  const ratio = panels.kwp / (inverter.watts / 1000);
  const values = { kwp: panels.kwp, inverterKw: inverter.watts / 1000, ratio };
  return ratio < rules.checks.panelRatio.warnBelow ? result("warn", "low", values) : result("pass", "ok", values);
}

/** Panel watts compared with the charge controller's stated input limit. */
export function mppt(ctx: Context): CheckResult {
  const { panels, inverter, rules } = ctx;
  if (!panels.present || !panels.qtyKnown || !panels.rated || panels.kwp <= 0) return result("na", "no_panels");
  const pvWatts = panels.kwp * 1000;
  if (inverter.mpptMaxPvWatts === null) return result("question", "no_data", { pvWatts });
  const allowed = rules.checks.mppt.maxPvOverRating * inverter.mpptMaxPvWatts;
  const values = { pvWatts, limitWatts: inverter.mpptMaxPvWatts, allowedWatts: allowed };
  return pvWatts <= allowed ? result("pass", "ok", values) : result("warn", "over_limit", values);
}
