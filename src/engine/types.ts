// Engine input and output shapes. The engine is pure: it takes confirmed quote items, the buyer's loads, the
// city's monthly sunshine and the rules from config/rules.json, and returns numbers plus a status per check.

export type Category = "inverter" | "battery" | "panel" | "protection" | "other";
export type Chemistry = "lifepo4" | "lithium" | "lead_acid" | "tubular" | "agm" | "gel";
export type ProtectionKind =
  | "pv_dc_breaker"
  | "battery_dc_breaker"
  | "ac_breaker"
  | "spd"
  | "earthing"
  | "cables"
  | "mounting"
  | "labour"
  | "commissioning";
export type Grid = "almost_never" | "some" | "most_of_the_day";

interface BaseItem {
  /** null = the quote did not say (or the reader could not read it). */
  qty: number | null;
  unitPrice?: number | null;
  warrantyYears?: number | null;
  label?: string;
}

export interface InverterItem extends BaseItem {
  category: "inverter";
  watts?: number | null;
  kva?: number | null;
  systemVolts?: number | null;
  surgeWatts?: number | null;
  mpptMaxPvWatts?: number | null;
  idleWatts?: number | null;
}

export interface BatteryItem extends BaseItem {
  category: "battery";
  volts?: number | null;
  ah?: number | null;
  kwh?: number | null;
  chemistry?: Chemistry | null;
}

export interface PanelItem extends BaseItem {
  category: "panel";
  watts?: number | null;
}

export interface ProtectionItem extends BaseItem {
  category: "protection";
  kind?: ProtectionKind | null;
}

export interface OtherItem extends BaseItem {
  category: "other";
}

export type QuoteItem = InverterItem | BatteryItem | PanelItem | ProtectionItem | OtherItem;

/** One appliance line, with its numbers carried in (golden cases keep their own numbers, not data/). */
export interface Load {
  id: string;
  qty: number;
  watts: number;
  duty: number;
  class: "continuous" | "one_at_a_time";
  motor: boolean;
  surge: number;
  dayHours: number;
  nightHours: number;
}

export type Fuel =
  | { weeklySpend: number }
  | { generatorKva: number; hoursPerDay: number; nairaPerLitre: number; litresPerHourPerKva: number };

export interface PriceBand {
  low: number;
  high: number;
  sources: number;
}

export type PricedCategory = "panel" | "battery" | "inverter";

export interface EngineInput {
  items: QuoteItem[];
  /** Grand total printed on the quote; when absent the engine adds up priced lines. */
  quoteTotal?: number | null;
  loads: Load[];
  /** Peak sun hours (kWh/m²/day) for January..December. */
  psh: number[];
  nightHours?: number | null;
  grid: Grid;
  fuel?: Fuel | null;
  priceBands?: Partial<Record<PricedCategory, PriceBand>>;
}

export type Status = "pass" | "tight" | "warn" | "check" | "question" | "fail" | "info" | "na";

export type ParamValue = number | string | string[] | null;
export type Params = Record<string, ParamValue>;

export interface CheckResult {
  status: Status;
  /** Why the status was given; also the message key under questions.<check>.<reason>. */
  reason: string;
  values: Params;
}

export type CheckId =
  | "carry"
  | "surge"
  | "nightBattery"
  | "panelsWorstMonth"
  | "panelRatio"
  | "voltage"
  | "mppt"
  | "safety"
  | "warranty"
  | "payback"
  | "priceCheck";

export type Verdict = "looks_right" | "check_before_you_pay" | "dont_pay_yet";

export interface Question {
  /** Message key: questions.<check>.<reason>. */
  key: string;
  params: Params;
}

export interface BatteryFix {
  sameType: {
    unitsTotal: number;
    unitsAdd: number;
    series: number;
    parallel: number;
    volts: number | null;
    ah: number | null;
    kwhPerUnit: number;
    addedCost: number | null;
  } | null;
  lifepo4: { unitsTotal: number; volts: number; ah: number; kwhPerUnit: number } | null;
}

export interface Fix {
  inverter: { kva: number; watts: number } | null;
  battery: BatteryFix | null;
  panels: { add: number; total: number; panelWatts: number; addedCost: number | null } | null;
}

export interface EngineResult {
  verdict: Verdict;
  checks: Record<CheckId, CheckResult>;
  fix: Fix;
  questions: Question[];
  /** roundTrip: the share of what goes into the battery that comes back out (config/rules.json battery.roundTripEfficiency, by
   * chemistry); the night's use is divided by it in needKwh, so a lead-acid quote needs more from its panels than a lithium one. */
  energy: { peakWatts: number; surgeWatts: number; nightKwh: number; dayKwh: number; needKwh: number | null; roundTrip: number };
  monthly: { pvKwh: number[]; coverage: number[] };
}
