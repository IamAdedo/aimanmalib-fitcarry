import { grade, result, type Context } from "../context";
import type { CheckResult } from "../types";

/** Can the inverter run everything that is on at once? */
export function carry(ctx: Context): CheckResult {
  const { inverter, peak, rules } = ctx;
  if (!inverter.present) return result("fail", "missing", { peakWatts: peak });
  if (!inverter.qtyKnown) return result("check", "quantity_unknown", { peakWatts: peak });
  if (!inverter.rated) return result("check", "no_rating", { peakWatts: peak });
  const values = { inverterWatts: inverter.watts, peakWatts: peak, ratio: peak > 0 ? inverter.watts / peak : null };
  if (peak <= 0) return result("pass", "no_load", values);
  const t = rules.checks.carry;
  const status = grade(inverter.watts / peak, t.pass, t.tight);
  return result(status, status === "pass" ? "ok" : status === "tight" ? "low_margin" : "too_small", values);
}

/** Can the inverter start the largest motor while everything else runs? */
export function surge(ctx: Context): CheckResult {
  const { inverter, rules } = ctx;
  if (!inverter.present || !inverter.qtyKnown || !inverter.rated) return result("na", "no_inverter");
  const capacity = inverter.surgeCapacity;
  const values = {
    surgeWatts: ctx.surge,
    capacityWatts: capacity,
    capacity: inverter.surgeStated ? "stated" : "assumed",
    multiplier: rules.inverter.surgeMultiplierDefault,
  };
  if (ctx.surge > capacity) return result("fail", "too_high", values);
  if (ctx.surge > rules.checks.surge.tightShareOfCapacity * capacity) return result("tight", "near_limit", values);
  return result("pass", "ok", values);
}
