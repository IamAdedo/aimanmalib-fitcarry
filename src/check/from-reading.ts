// Turns the quote reader's output (/api/extract, src/ai/reading.ts) into form lines the buyer checks before the engine runs.
// The reader only reads (ADR 0001): every line it returns lands in the editable form, and lines it was unsure about must be
// confirmed by the buyer first. Which reader categories map to which form line lives in config/check.json "readerCategories".
import checkConfig from "@config/check.json";
import type { Category, Chemistry, ProtectionKind } from "@/engine";
import type { Reading, ReadItem } from "@/ai/reading";
import type { Catalog } from "./catalog";
import { newKey, type ItemRow, type ReadMark } from "./draft";

type Target = { category: Category; kind?: ProtectionKind };

const TARGETS = checkConfig.readerCategories as Record<string, Target>;

const positive = (n: number | null): number | null => (n !== null && Number.isFinite(n) && n > 0 ? n : null);

/** kW given instead of W (a "5 kW" inverter or a "0.55 kW" panel) counts as watts. */
function watts(spec: ReadItem["spec"]): number | null {
  return positive(spec.w) ?? (positive(spec.kw) !== null ? Math.round((spec.kw as number) * 1000) : null);
}

/** Price per unit: printed, or the line total split over the quantity. */
function unitPrice(item: ReadItem): number | null {
  const each = positive(item.unit_price);
  if (each !== null) return each;
  const total = positive(item.line_total);
  const qty = positive(item.quantity);
  return total !== null && qty !== null ? Math.round(total / qty) : total !== null && qty === null ? total : null;
}

function toRow(item: ReadItem, catalog: Catalog): ItemRow | null {
  const target = TARGETS[item.category];
  if (!target) return null;
  const s = item.spec;
  const read: ReadMark = { confidence: item.confidence as ReadMark["confidence"], source: item.source_text, confirmed: item.confidence !== "low" };
  const qty = positive(item.quantity);
  const base = {
    key: newKey(target.category),
    category: target.category,
    qty: qty ?? (target.category === "protection" || target.category === "other" ? 1 : null),
    unitPrice: unitPrice(item),
    warrantyYears: positive(item.warranty_years),
    read,
  };
  switch (target.category) {
    case "inverter":
      return { ...base, kva: positive(s.kva), watts: watts(s), systemVolts: positive(s.v), mpptMaxPvWatts: positive(s.mppt_max_pv_w) };
    case "battery": {
      const volts = positive(s.v);
      const kwh = positive(s.kwh);
      const ah = positive(s.ah) ?? (kwh !== null && volts !== null ? Math.round((kwh * 1000) / volts) : null);
      const chemistry = s.chemistry && catalog.chemistries.includes(s.chemistry as Chemistry) ? (s.chemistry as Chemistry) : null;
      return { ...base, volts, ah, chemistry };
    }
    case "panel":
      return { ...base, watts: watts(s) };
    case "protection":
      return { ...base, kind: target.kind && catalog.protectionKinds.includes(target.kind) ? target.kind : null };
    default:
      return { ...base, label: [item.brand, item.model, item.description].filter(Boolean).join(" ").trim() || item.source_text };
  }
}

export interface ReadLines {
  items: ItemRow[];
  quoteTotal: number | null;
  notes: string[];
}

/** The reading as form lines; null when it holds no line the form can show (nothing to check). */
export function linesFromReading(reading: Reading, catalog: Catalog): ReadLines | null {
  const items = reading.items.map((i) => toRow(i, catalog)).filter((r): r is ItemRow => r !== null);
  if (items.length === 0) return null;
  return { items, quoteTotal: positive(reading.quote_total), notes: reading.unreadable.filter((n) => n.trim() !== "") };
}

/** Lines the reader was unsure about and the buyer has not yet confirmed, fixed or removed. */
export function unconfirmed(items: ItemRow[]): ItemRow[] {
  return items.filter((r) => r.read && !r.read.confirmed);
}
