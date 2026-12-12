import { result, type Context } from "../context";
import type { CheckResult, PricedCategory } from "../types";

/** Generator running cost per month from the buyer's weekly spend, or from generator size and daily hours. */
export function generatorMonthly(ctx: Context): number | null {
  const fuel = ctx.input.fuel;
  const p = ctx.rules.payback;
  if (!fuel) return null;
  if ("weeklySpend" in fuel) return fuel.weeklySpend * p.weeksPerMonth;
  return fuel.generatorKva * fuel.litresPerHourPerKva * fuel.hoursPerDay * fuel.nairaPerLitre * p.daysPerMonth;
}

/** Share of generator use the system replaces in each month: limited by the battery (nights) and the panels (that month). */
export function coverage(pvKwh: number[], ctx: Context, batteryRatio: number): number[] {
  return pvKwh.map((pv) => Math.max(0, Math.min(1, batteryRatio, ctx.needKwh > 0 ? pv / ctx.needKwh : 1)));
}

export function payback(ctx: Context, monthlyCoverage: number[]): CheckResult {
  const monthly = generatorMonthly(ctx);
  if (monthly === null) return result("na", "no_fuel");
  const p = ctx.rules.payback;
  const mean = monthlyCoverage.reduce((s, v) => s + v, 0) / (monthlyCoverage.length || 1);
  const savings = monthly * mean;
  const base = { generatorMonthly: monthly, meanCoverage: mean, savingsMonthly: savings, horizonMonths: p.horizonMonths };
  if (ctx.total === null) return result("na", "no_price", base);
  const years = ctx.rules.battery.leadReplacementYears;
  const replacements = ctx.battery.lead ? Math.ceil(p.horizonMonths / (years * 12)) - 1 : 0;
  const replacementCost = replacements === 0 ? 0 : ctx.battery.price === null ? null : replacements * ctx.battery.price;
  const values = {
    ...base,
    total: ctx.total,
    months: savings > 0 ? ctx.total / savings : null,
    batteryReplacements: replacements,
    solarHorizon: replacementCost === null ? null : ctx.total + replacementCost,
    generatorHorizon: monthly * p.horizonMonths,
  };
  return result("info", savings > 0 ? "estimate" : "no_savings", values);
}

/** ₦ per panel watt, ₦ per usable battery kWh, ₦ per inverter kVA; compared with a price band only when it has enough sources. */
export function priceCheck(ctx: Context): CheckResult {
  const { panels, battery, inverter, rules, input } = ctx;
  const metrics: Record<PricedCategory, number | null> = {
    panel: panels.price !== null && panels.kwp > 0 ? panels.price / (panels.kwp * 1000) : null,
    battery: battery.price !== null && battery.usableKwh > 0 ? battery.price / battery.usableKwh : null,
    inverter: inverter.price !== null && inverter.kva > 0 ? inverter.price / inverter.kva : null,
  };
  const known = (Object.keys(metrics) as PricedCategory[]).filter((c) => metrics[c] !== null);
  const values = { panelPerWatt: metrics.panel, batteryPerUsableKwh: metrics.battery, inverterPerKva: metrics.inverter };
  if (!known.length) return result("na", "no_price", values);
  const above: string[] = [];
  const below: string[] = [];
  let banded = 0;
  for (const c of known) {
    const band = input.priceBands?.[c];
    if (!band || band.sources < rules.priceCheck.minSourcesPerCategory) continue;
    banded += 1;
    const m = metrics[c] as number;
    if (m > band.high) above.push(c);
    else if (m < band.low) below.push(c);
  }
  const withBands = { ...values, above, below };
  if (above.length) return result("warn", "above_band", withBands);
  if (below.length) return result("question", "below_band", withBands);
  return banded ? result("pass", "within_band", withBands) : result("info", "metrics_only", withBands);
}
