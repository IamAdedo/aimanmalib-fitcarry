// The buyer's answers while they fill the form, and the one function that turns them into engine input.
// Numbers stay null until typed, so an empty field reads as "the quote did not say" (ADR 0016).
import checkConfig from "@config/check.json";
import type { Category, Chemistry, EngineInput, Grid, Load, ProtectionKind, QuoteItem } from "@/engine";
import type { Appliance, Catalog } from "./catalog";

/** How a line read from the buyer's quote was read; "low" lines wait for the buyer to confirm, fix or remove them. */
export interface ReadMark {
  confidence: "high" | "medium" | "low";
  /** The words on the quote this line came from (long digit runs masked by the server). */
  source: string;
  confirmed: boolean;
}

export interface ItemRow {
  key: string;
  category: Category;
  qty: number | null;
  unitPrice: number | null;
  warrantyYears: number | null;
  kva?: number | null;
  watts?: number | null;
  systemVolts?: number | null;
  mpptMaxPvWatts?: number | null;
  volts?: number | null;
  ah?: number | null;
  chemistry?: Chemistry | null;
  kind?: ProtectionKind | null;
  label?: string;
  /** Set when the line came from the quote reader rather than being typed. */
  read?: ReadMark;
}

export interface LoadRow {
  /** Appliance id from data/appliances.json, or "other-<n>" for an appliance the buyer named. */
  id: string;
  qty: number;
  dayHours: number;
  nightHours: number;
  other?: { name: string; watts: number };
}

export type FuelAnswer =
  | { mode: "spend"; weeklySpend: number | null }
  | { mode: "generator"; generatorKva: number | null; hoursPerDay: number | null };

export interface Draft {
  version: 1;
  /** Set while the form still holds a made-up sample quote unchanged (data/samples); cleared on the first edit. */
  sampleId?: string;
  /** Set while the form still holds a quote from a real pair unchanged (data/real-pairs, "<pair id>:<position>"); cleared on the first edit. */
  realId?: string;
  items: ItemRow[];
  quoteTotal: number | null;
  loads: LoadRow[];
  presetId: string | null;
  cityId: string;
  nightHours: number;
  grid: Grid;
  fuel: FuelAnswer;
}

let counter = 0;
export function newKey(prefix = "row"): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

export function emptyItem(category: Category): ItemRow {
  return { key: newKey(category), category, qty: category === "protection" || category === "other" ? 1 : null, unitPrice: null, warrantyYears: null };
}

export function emptyDraft(catalog: Catalog): Draft {
  return {
    version: 1,
    items: (checkConfig.startingItems as Category[]).map(emptyItem),
    quoteTotal: null,
    loads: [],
    presetId: null,
    cityId: catalog.defaultCityId,
    nightHours: catalog.nightHoursDefault,
    grid: (catalog.grids[1] ?? catalog.grids[0]) as Grid,
    fuel: { mode: "spend", weeklySpend: null },
  };
}

/** A preset fills the appliance list; the buyer edits counts and hours afterwards. */
export function presetLoads(catalog: Catalog, presetId: string): LoadRow[] {
  const preset = catalog.presets.find((p) => p.id === presetId);
  if (!preset) return [];
  const known = new Set(catalog.appliances.map((a) => a.id));
  return preset.loads.filter((l) => known.has(l.id)).map((l) => ({ ...l }));
}

export function loadFromAppliance(a: Appliance): LoadRow {
  return { id: a.id, qty: 1, dayHours: a.defaultHours.day, nightHours: a.defaultHours.night };
}

function toLoad(row: LoadRow, catalog: Catalog): Load | null {
  if (row.qty <= 0) return null;
  if (row.other) {
    if (!(row.other.watts > 0)) return null;
    return {
      id: row.id,
      qty: row.qty,
      watts: row.other.watts,
      duty: 1,
      class: "continuous",
      motor: false,
      surge: 1,
      dayHours: row.dayHours,
      nightHours: row.nightHours,
    };
  }
  const a = catalog.appliances.find((x) => x.id === row.id);
  if (!a) return null;
  return {
    id: a.id,
    qty: row.qty,
    watts: a.watts,
    duty: a.duty,
    class: a.class,
    motor: a.motor,
    surge: a.surge,
    dayHours: row.dayHours,
    nightHours: row.nightHours,
  };
}

function toItem(row: ItemRow): QuoteItem {
  const base = { qty: row.qty, unitPrice: row.unitPrice, warrantyYears: row.warrantyYears };
  switch (row.category) {
    case "inverter":
      return {
        ...base,
        category: "inverter",
        kva: row.kva ?? null,
        watts: row.watts ?? null,
        systemVolts: row.systemVolts ?? null,
        mpptMaxPvWatts: row.mpptMaxPvWatts ?? null,
      };
    case "battery":
      return { ...base, category: "battery", volts: row.volts ?? null, ah: row.ah ?? null, chemistry: row.chemistry ?? null };
    case "panel":
      return { ...base, category: "panel", watts: row.watts ?? null };
    case "protection":
      return { ...base, category: "protection", kind: row.kind ?? null };
    default:
      return { ...base, category: "other", label: row.label ?? "" };
  }
}

export function cityPsh(catalog: Catalog, cityId: string): number[] {
  return (catalog.cities.find((c) => c.id === cityId) ?? catalog.cities[0])?.psh ?? [];
}

/** Turns the form into engine input. Empty lines of a hand-entered quote (nothing typed) are left out. */
export function toEngineInput(draft: Draft, catalog: Catalog): EngineInput {
  const fuel = draft.fuel;
  return {
    items: draft.items.filter((r) => !isBlankItem(r)).map(toItem),
    quoteTotal: draft.quoteTotal,
    loads: draft.loads.map((l) => toLoad(l, catalog)).filter((l): l is Load => l !== null),
    psh: cityPsh(catalog, draft.cityId),
    nightHours: draft.nightHours,
    grid: draft.grid,
    priceBands: catalog.priceBands,
    fuel:
      fuel.mode === "spend"
        ? fuel.weeklySpend && fuel.weeklySpend > 0
          ? { weeklySpend: fuel.weeklySpend }
          : null
        : fuel.generatorKva && fuel.hoursPerDay
          ? {
              generatorKva: fuel.generatorKva,
              hoursPerDay: fuel.hoursPerDay,
              nairaPerLitre: catalog.petrol.nairaPerLitre,
              litresPerHourPerKva: catalog.generator.litresPerHourPerKva,
            }
          : null,
  };
}

const SPEC_FIELDS = ["kva", "watts", "systemVolts", "mpptMaxPvWatts", "volts", "ah", "chemistry", "kind", "unitPrice", "warrantyYears"] as const;

/** A main-part line where nothing at all was typed. Protection and other lines always count once added. */
export function isBlankItem(row: ItemRow): boolean {
  if (row.category === "protection" || row.category === "other") return false;
  return row.qty === null && SPEC_FIELDS.every((f) => row[f] === null || row[f] === undefined);
}

/** True when the buyer has entered at least one quote line and one appliance: enough for a meaningful check. */
export function readyForResult(draft: Draft): boolean {
  return draft.items.some((r) => !isBlankItem(r)) && draft.loads.some((l) => l.qty > 0);
}
