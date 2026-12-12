import type { Rules } from "./rules";
import type { BatteryItem, Chemistry, InverterItem, PanelItem, QuoteItem } from "./types";

const has = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/** Price of a line when both quantity and unit price are known. */
export function lineTotal(item: QuoteItem): number | null {
  return has(item.qty) && has(item.unitPrice) ? item.qty * item.unitPrice : null;
}

function sumPrices(items: QuoteItem[]): number | null {
  const totals = items.map(lineTotal);
  return items.length > 0 && totals.every(has) ? totals.reduce((s, v) => s + v, 0) : null;
}

export interface InverterSummary {
  present: boolean;
  qtyKnown: boolean;
  rated: boolean;
  watts: number;
  kva: number;
  volts: number | null;
  surgeCapacity: number;
  surgeStated: boolean;
  mpptMaxPvWatts: number | null;
  idleWatts: number;
  price: number | null;
}

export function summariseInverter(items: QuoteItem[], rules: Rules): InverterSummary {
  const lines = items.filter((i): i is InverterItem => i.category === "inverter");
  const pf = rules.inverter.powerFactor;
  const qtyKnown = lines.every((l) => has(l.qty));
  const rated = lines.length > 0 && lines.every((l) => has(l.watts) || has(l.kva));
  let watts = 0;
  let kva = 0;
  let surge = 0;
  let idle = 0;
  let units = 0;
  for (const l of lines) {
    const q = has(l.qty) ? l.qty : 0;
    const w = has(l.watts) ? l.watts : has(l.kva) ? l.kva * pf * 1000 : 0;
    watts += w * q;
    kva += (has(l.kva) ? l.kva : w / pf / 1000) * q;
    surge += (has(l.surgeWatts) ? l.surgeWatts : w * rules.inverter.surgeMultiplierDefault) * q;
    idle += (has(l.idleWatts) ? l.idleWatts : rules.inverter.idleWattsDefault) * q;
    units += q;
  }
  const mppt = lines.map((l) => (has(l.mpptMaxPvWatts) && has(l.qty) ? l.mpptMaxPvWatts * l.qty : null));
  return {
    present: lines.length > 0,
    qtyKnown,
    rated,
    watts,
    kva,
    volts: lines.map((l) => l.systemVolts).find(has) ?? null,
    surgeCapacity: surge,
    surgeStated: lines.length > 0 && lines.every((l) => has(l.surgeWatts)),
    mpptMaxPvWatts: lines.length > 0 && mppt.every(has) ? mppt.reduce((s, v) => s + v, 0) : null,
    idleWatts: units > 0 ? idle : rules.inverter.idleWattsDefault,
    price: sumPrices(lines),
  };
}

export interface BatterySummary {
  present: boolean;
  qtyKnown: boolean;
  rated: boolean;
  units: number;
  nominalKwh: number;
  usableKwh: number;
  roundTrip: number;
  unitVolts: number[];
  voltsKnown: boolean;
  mixedType: boolean;
  lead: boolean;
  first: { volts: number | null; ah: number | null; kwhPerUnit: number; chemistry: Chemistry; unitPrice: number | null } | null;
  price: number | null;
}

export function unitKwh(b: BatteryItem): number | null {
  if (has(b.kwh)) return b.kwh;
  if (has(b.volts) && has(b.ah)) return (b.volts * b.ah) / 1000;
  return null;
}

const LEAD: Chemistry[] = ["lead_acid", "tubular", "agm", "gel"];

export function summariseBattery(items: QuoteItem[], rules: Rules): BatterySummary {
  const lines = items.filter((i): i is BatteryItem => i.category === "battery");
  const dod = rules.battery.depthOfDischarge;
  const rt = rules.battery.roundTripEfficiency;
  const eta = rules.inverter.efficiency;
  let units = 0;
  let nominal = 0;
  let usable = 0;
  // Unknown chemistry is read as lead-acid: the cautious reading for a quote that does not say.
  const chem = (b: BatteryItem): Chemistry => b.chemistry ?? "lead_acid";
  for (const b of lines) {
    const q = has(b.qty) ? b.qty : 0;
    const k = unitKwh(b) ?? 0;
    units += q;
    nominal += k * q;
    usable += k * q * dod[chem(b)] * eta;
  }
  const signature = (b: BatteryItem) => `${chem(b)}|${b.volts ?? ""}|${b.ah ?? ""}|${b.kwh ?? ""}`;
  const head = lines[0];
  return {
    present: lines.length > 0,
    qtyKnown: lines.every((b) => has(b.qty)),
    rated: lines.length > 0 && lines.every((b) => unitKwh(b) !== null),
    units,
    nominalKwh: nominal,
    usableKwh: usable,
    roundTrip: lines.length ? Math.min(...lines.map((b) => rt[chem(b)])) : rt.lifepo4,
    unitVolts: lines.map((b) => b.volts).filter(has),
    voltsKnown: lines.length > 0 && lines.every((b) => has(b.volts)),
    mixedType: new Set(lines.map(signature)).size > 1,
    lead: lines.some((b) => LEAD.includes(chem(b))),
    first: head
      ? {
          volts: head.volts ?? null,
          ah: head.ah ?? null,
          kwhPerUnit: unitKwh(head) ?? 0,
          chemistry: chem(head),
          unitPrice: head.unitPrice ?? null,
        }
      : null,
    price: sumPrices(lines),
  };
}

export interface PanelSummary {
  present: boolean;
  qtyKnown: boolean;
  rated: boolean;
  count: number;
  kwp: number;
  panelWatts: number | null;
  unitPrice: number | null;
  price: number | null;
}

export function summarisePanels(items: QuoteItem[]): PanelSummary {
  const lines = items.filter((i): i is PanelItem => i.category === "panel");
  let count = 0;
  let watts = 0;
  for (const p of lines) {
    const q = has(p.qty) ? p.qty : 0;
    count += q;
    watts += (has(p.watts) ? p.watts : 0) * q;
  }
  return {
    present: lines.length > 0,
    qtyKnown: lines.every((p) => has(p.qty)),
    rated: lines.length > 0 && lines.every((p) => has(p.watts)),
    count,
    kwp: watts / 1000,
    panelWatts: lines.map((p) => p.watts).find(has) ?? null,
    unitPrice: lines.map((p) => p.unitPrice).find(has) ?? null,
    price: sumPrices(lines),
  };
}

/** Grand total: the printed total, otherwise the sum of priced lines (null when no line has a price). */
export function quoteTotal(items: QuoteItem[], printed: number | null | undefined): number | null {
  if (has(printed)) return printed;
  const totals = items.map(lineTotal).filter(has);
  return totals.length ? totals.reduce((s, v) => s + v, 0) : null;
}
