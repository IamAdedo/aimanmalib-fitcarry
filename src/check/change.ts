// One "what if" change to the buyer's answers, as Ask FitCarry's run_check tool describes it (PRD 5.5). The server runs it to
// answer a question; the browser runs the same function when the buyer presses "Apply this change", so both see one result.
import type { Category, Grid } from "@/engine";
import type { Catalog } from "./catalog";
import { emptyItem, loadFromAppliance, type Draft, type ItemRow } from "./draft";

export type ChangedCategory = Extract<Category, "inverter" | "battery" | "panel">;

export interface AskChange {
  addLoads: { applianceId: string; qty: number }[];
  removeLoads: string[];
  nightHours: number | null;
  grid: Grid | null;
  items: { category: ChangedCategory; qty: number | null; kva: number | null; watts: number | null }[];
}

export const noChange: AskChange = { addLoads: [], removeLoads: [], nightHours: null, grid: null, items: [] };

export function isEmptyChange(c: AskChange): boolean {
  return !c.addLoads.length && !c.removeLoads.length && c.nightHours === null && c.grid === null && !c.items.length;
}

function changeItem(rows: ItemRow[], change: AskChange["items"][number]): ItemRow[] {
  const at = rows.findIndex((r) => r.category === change.category);
  const base = at >= 0 ? rows[at]! : emptyItem(change.category);
  const next: ItemRow = { ...base };
  if (change.qty !== null) next.qty = change.qty;
  if (change.category === "inverter" && change.kva !== null) next.kva = change.kva;
  if (change.category === "panel" && change.watts !== null) next.watts = change.watts;
  return at >= 0 ? rows.map((r, i) => (i === at ? next : r)) : [...rows, next];
}

/** Applies a change to a copy of the answers. Unknown appliances and impossible values are ignored, never guessed. */
export function applyChange(draft: Draft, change: AskChange, catalog: Catalog): Draft {
  const { sampleId: _sample, realId: _real, ...rest } = draft;
  void _sample;
  void _real;
  const removed = new Set(change.removeLoads);
  let loads = rest.loads.filter((l) => !removed.has(l.id));
  for (const add of change.addLoads) {
    const appliance = catalog.appliances.find((a) => a.id === add.applianceId);
    if (!appliance || !(add.qty > 0)) continue;
    const have = loads.find((l) => l.id === add.applianceId && !l.other);
    loads = have
      ? loads.map((l) => (l === have ? { ...l, qty: l.qty + add.qty } : l))
      : [...loads, { ...loadFromAppliance(appliance), qty: add.qty }];
  }
  let items = rest.items;
  for (const c of change.items) items = changeItem(items, c);
  const nightHours = change.nightHours !== null && change.nightHours >= 0 && change.nightHours <= 24 ? change.nightHours : rest.nightHours;
  const grid = change.grid !== null && catalog.grids.includes(change.grid) ? change.grid : rest.grid;
  return { ...rest, loads, items, nightHours, grid };
}
