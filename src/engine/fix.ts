import { nominalVolts } from "./checks/battery";
import type { Context } from "./context";
import type { BatteryFix, CheckId, CheckResult, Fix } from "./types";

const NOT_OK = new Set(["tight", "fail"]);
/** Rounds up, ignoring floating-point dust (4.0000000001 stays 4). */
const ceil = (x: number) => Math.ceil(x - 1e-9);

/** Smallest standard inverter, larger than the quoted one, that passes both carry and surge. */
function inverterFix(ctx: Context): Fix["inverter"] {
  const { rules, peak, surge, inverter } = ctx;
  const pf = rules.inverter.powerFactor;
  const current = inverter.present && inverter.rated ? inverter.watts : 0;
  for (const kva of rules.fix.inverterSizesKva) {
    const watts = kva * pf * 1000;
    if (watts <= current) continue;
    const carryOk = peak <= 0 || watts / peak >= rules.checks.carry.pass;
    const surgeOk = surge <= rules.checks.surge.tightShareOfCapacity * watts * rules.inverter.surgeMultiplierDefault;
    if (carryOk && surgeOk) return { kva, watts };
  }
  return null;
}

function batteryFix(ctx: Context, voltage: CheckResult): BatteryFix {
  const { rules, battery, inverter, nightKwh } = ctx;
  const eta = rules.inverter.efficiency;
  const target = nightKwh * rules.checks.nightBattery.pass;
  let sameType: BatteryFix["sameType"] = null;
  const first = battery.first;
  // A whole series count is known when the wiring is fine or only the quantity is off (that is what the fix corrects).
  const wired = voltage.reason === "ok" || voltage.reason === "qty_not_multiple";
  const series = wired && typeof voltage.values.series === "number" ? voltage.values.series : null;
  if (first && first.kwhPerUnit > 0 && !battery.mixedType && battery.qtyKnown && series !== null) {
    const needNominal = target / (rules.battery.depthOfDischarge[first.chemistry] * eta);
    const units = ceil(ceil(needNominal / first.kwhPerUnit) / series) * series;
    const add = units - battery.units;
    sameType = {
      unitsTotal: units,
      unitsAdd: add,
      series,
      parallel: units / series,
      volts: first.volts,
      ah: first.ah,
      kwhPerUnit: first.kwhPerUnit,
      addedCost: first.unitPrice === null ? null : add * first.unitPrice,
    };
  }
  let lifepo4: BatteryFix["lifepo4"] = null;
  const units = rules.fix.lifepo4Unit as Record<string, { volts: number; ah: number }>;
  const unit = inverter.volts === null ? undefined : units[String(nominalVolts(inverter.volts, rules))];
  if (unit) {
    const kwhPerUnit = (unit.volts * unit.ah) / 1000;
    const needNominal = target / (rules.battery.depthOfDischarge.lifepo4 * eta);
    lifepo4 = { unitsTotal: ceil(needNominal / kwhPerUnit), volts: unit.volts, ah: unit.ah, kwhPerUnit };
  }
  return { sameType, lifepo4 };
}

function panelFix(ctx: Context): Fix["panels"] {
  const { rules, panels, needKwh, input } = ctx;
  if (panels.present && (!panels.qtyKnown || !panels.rated)) return null;
  const watts = panels.panelWatts ?? rules.pv.defaultPanelWatts;
  const worst = Math.min(...input.psh);
  const needKwp = (needKwh * rules.checks.panelsWorstMonth.pass) / (worst * rules.pv.performanceRatio);
  const add = ceil(((needKwp - panels.kwp) * 1000) / watts);
  if (add <= 0) return null;
  return { add, total: panels.count + add, panelWatts: watts, addedCost: panels.unitPrice === null ? null : add * panels.unitPrice };
}

/** What would make the quote pass: computed only for checks that are tight or failing. */
export function suggestFix(ctx: Context, checks: Record<CheckId, CheckResult>): Fix {
  const needInverter = NOT_OK.has(checks.carry.status) || NOT_OK.has(checks.surge.status);
  const needBattery = NOT_OK.has(checks.nightBattery.status);
  const needPanels = NOT_OK.has(checks.panelsWorstMonth.status);
  return {
    inverter: needInverter ? inverterFix(ctx) : null,
    battery: needBattery ? batteryFix(ctx, checks.voltage) : null,
    panels: needPanels ? panelFix(ctx) : null,
  };
}
