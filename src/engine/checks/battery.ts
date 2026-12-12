import { grade, result, type Context } from "../context";
import type { Rules } from "../rules";
import type { CheckResult } from "../types";

/** Will the battery bank last through the night window? */
export function nightBattery(ctx: Context): CheckResult {
  const { battery, nightKwh, nightHours, rules } = ctx;
  if (nightKwh <= 0) return result("na", "no_night_load");
  if (!battery.present) return result("fail", "missing", { nightKwh, ratio: 0, hours: 0 });
  if (!battery.qtyKnown) return result("check", "quantity_unknown", { nightKwh });
  if (!battery.rated) return result("check", "no_rating", { nightKwh });
  const ratio = battery.usableKwh / nightKwh;
  const values = {
    nominalKwh: battery.nominalKwh,
    usableKwh: battery.usableKwh,
    nightKwh,
    ratio,
    hours: battery.usableKwh / (nightKwh / nightHours),
    nightHours,
  };
  const t = rules.checks.nightBattery;
  const status = grade(ratio, t.pass, t.tight);
  return result(status, status === "pass" ? "ok" : "short", values);
}

/** Maps 12.8 V to 12 V, 25.6 V to 24 V, 51.2 V to 48 V; other voltages stay as they are. */
export function nominalVolts(v: number, rules: Rules): number {
  const family = rules.battery.voltageFamilies.find((f) => f.some((x) => Math.abs(x - v) < 0.05));
  return family?.[0] ?? v;
}

/** Can the batteries be wired to the inverter's system voltage with the quantity quoted? */
export function voltage(ctx: Context): CheckResult {
  const { battery, inverter, rules } = ctx;
  if (!battery.present) return result("na", "no_battery");
  if (!battery.qtyKnown) return result("check", "quantity_unknown");
  if (inverter.volts === null || !battery.voltsKnown)
    return result("check", "no_voltage", { inverterVolts: inverter.volts });
  const families = [...new Set(battery.unitVolts.map((v) => nominalVolts(v, rules)))];
  const unitVolts = battery.unitVolts[0] as number;
  const base = { inverterVolts: inverter.volts, unitVolts, units: battery.units };
  if (families.length > 1) return result("fail", "mixed_voltage", { ...base, unitVoltsList: battery.unitVolts.map(String) });
  const series = nominalVolts(inverter.volts, rules) / (families[0] as number);
  const whole = Math.round(series);
  if (whole < 1 || Math.abs(series - whole) > rules.checks.voltage.wholeSeriesTolerance)
    return result("fail", "not_whole_series", { ...base, series });
  if (battery.units % whole !== 0) return result("fail", "qty_not_multiple", { ...base, series: whole });
  if (battery.mixedType) return result("warn", "mixed_battery", { ...base, series: whole });
  return result("pass", "ok", { ...base, series: whole, parallel: battery.units / whole });
}
