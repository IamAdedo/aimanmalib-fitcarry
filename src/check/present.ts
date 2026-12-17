// Turns an engine result into what the results page shows: up to eight cards in a fixed order, each with one status,
// one sentence and its numbers, plus the notes from related checks. Pure, so it is unit-tested.
import checkConfig from "@config/check.json";
import { defaultRules, type CheckId, type CheckResult, type EngineResult, type Params, type Rules, type Status } from "@/engine";
import type { Locale } from "@/config/site";
import { formatMessage, type FormatParams } from "@/i18n/format";
import { translate } from "@/i18n/translate";

export type CardId = "carry" | "surge" | "nightBattery" | "panels" | "voltage" | "safety" | "payback" | "priceCheck";

/** Card → the checks it shows. The first check gives the card's sentence; the rest add notes when they did not pass. */
export const CARDS: Record<CardId, CheckId[]> = {
  carry: ["carry"],
  surge: ["surge"],
  nightBattery: ["nightBattery"],
  panels: ["panelsWorstMonth", "panelRatio", "mppt"],
  voltage: ["voltage"],
  safety: ["safety", "warranty"],
  payback: ["payback"],
  priceCheck: ["priceCheck"],
};

export const CARD_ORDER = Object.keys(CARDS) as CardId[];

/** Higher = worse. A card takes the worst status among its checks. */
const SEVERITY: Record<Status, number> = { na: 0, info: 1, pass: 2, question: 3, warn: 4, check: 4, tight: 5, fail: 6 };

export type Tone = "pass" | "warn" | "fail" | "neutral";

/** The tone of the verdict band, chips and cards. */
export const verdictTone = { looks_right: "pass", check_before_you_pay: "warn", dont_pay_yet: "fail" } as const;

export function toneOf(status: Status): Tone {
  if (status === "fail") return "fail";
  if (status === "tight" || status === "warn" || status === "check" || status === "question") return "warn";
  if (status === "pass") return "pass";
  return "neutral";
}

export function worst(statuses: Status[]): Status {
  return statuses.reduce<Status>((w, s) => (SEVERITY[s] > SEVERITY[w] ? s : w), "na");
}

const decimals = checkConfig.decimals as Record<string, number>;
const kinds = checkConfig.paramKinds as Record<string, string>;

/** Rounds by parameter kind (config/check.json) and names list items (protection kinds, categories, appliances). */
export function displayParams(locale: Locale, params: Params): FormatParams {
  const out: FormatParams = {};
  for (const [name, value] of Object.entries(params)) {
    if (typeof value === "number") {
      const kind = kinds[name];
      const d = kind === undefined ? undefined : decimals[kind];
      out[name] = kind === "share" ? Math.round(value * 100) : d === undefined ? value : roundTo(value, d);
    } else if (Array.isArray(value)) {
      out[name] = value.map((v) => nameOf(locale, v));
    } else {
      out[name] = value;
    }
  }
  return out;
}

function roundTo(value: number, places: number): number {
  const f = 10 ** places;
  return Math.round(value * f) / f;
}

/** A list value can be a protection kind, a quote category or an appliance id; each has a name in the catalog. */
export function nameOf(locale: Locale, id: string): string {
  for (const group of ["protection", "categoryPlural", "appliance"]) {
    const key = `${group}.${id}`;
    const name = translate(locale, key);
    if (name !== key) return name;
  }
  return id;
}

export interface CardNote {
  check: CheckId;
  text: string;
}

export interface CardView {
  id: CardId;
  status: Status;
  tone: Tone;
  text: string;
  notes: CardNote[];
}

export function reasonText(locale: Locale, check: CheckId, result: CheckResult): string {
  const key = `result.reason.${check}.${result.reason}`;
  if (translate(locale, key) === key) return translate(locale, "result.reason.fallback");
  const params = displayParams(locale, result.values);
  if (check === "priceCheck") params.parts = priceParts(locale, params);
  return formatMessage(locale, key, params);
}

/** Only the price metrics the quote allows (a part without a price is left out, not shown as "?"). */
function priceParts(locale: Locale, params: FormatParams): string {
  const parts: [string, string][] = [
    ["panel", "panelPerWatt"],
    ["battery", "batteryPerUsableKwh"],
    ["inverter", "inverterPerKva"],
  ];
  return parts
    .filter(([, param]) => typeof params[param] === "number")
    .map(([part]) => formatMessage(locale, `priceParts.${part}`, params))
    .join(", ")
    .replace(/^./, (c) => c.toLocaleUpperCase(locale));
}

/** Price check reasons that come from a comparison with a dated price band (the others only restate the quote). */
const BANDED_REASONS = ["within_band", "above_band", "below_band"];

/**
 * Whether a card belongs on the page. The price check is left out unless some part was compared with a price band
 * built from enough dated public listings (rules.priceCheck.minSourcesPerCategory); rules.priceCheck.showWithoutBands
 * brings it back.
 */
export function isShown(id: CardId, result: EngineResult, rules: Rules = defaultRules): boolean {
  if (id !== "priceCheck" || rules.priceCheck.showWithoutBands) return true;
  return BANDED_REASONS.includes(result.checks.priceCheck.reason);
}

export function cardViews(locale: Locale, result: EngineResult, rules: Rules = defaultRules): CardView[] {
  return CARD_ORDER.filter((id) => isShown(id, result, rules)).map((id) => {
    const [main, ...extra] = CARDS[id];
    const status = worst(CARDS[id].map((c) => result.checks[c].status));
    const notes = extra
      .filter((c) => !["pass", "na", "info"].includes(result.checks[c].status))
      .map((c) => ({ check: c, text: reasonText(locale, c, result.checks[c]) }));
    return { id, status, tone: toneOf(status), text: reasonText(locale, main as CheckId, result.checks[main as CheckId]), notes };
  });
}

/** The verdict banner's one-line reason: the first card, in page order, with the worst status. */
export function leadCard(cards: CardView[]): CardView | undefined {
  const top = worst(cards.map((c) => c.status));
  return cards.find((c) => c.status === top);
}

/**
 * The result answers first (ADR 0056): the cards that need a look stay open, worst first (page order among equals, so
 * the verdict's own reason leads); the cards that passed or only inform are folded away.
 */
export function splitCards(cards: CardView[]): { look: CardView[]; fine: CardView[] } {
  const needsLook = (c: CardView) => c.tone === "fail" || c.tone === "warn";
  const look = cards.filter(needsLook).sort((a, b) => SEVERITY[b.status] - SEVERITY[a.status]);
  return { look, fine: cards.filter((c) => !needsLook(c)) };
}

export function questionTexts(locale: Locale, result: EngineResult): string[] {
  return result.questions.map((q) => formatMessage(locale, q.key, displayParams(locale, q.params)));
}

/** "To make this quote work", one sentence per part to change; empty when nothing needs adding. */
export function fixLines(result: EngineResult, t: (key: string, params?: Record<string, string | number>) => string, format: (n: number) => string): string[] {
  const { inverter, battery, panels } = result.fix;
  const lines: string[] = [];
  if (inverter) lines.push(t("fix.inverter", { kva: format(inverter.kva), watts: format(inverter.watts) }));
  if (battery?.sameType) {
    const s = battery.sameType;
    const cost = s.addedCost ? ` ${t("fix.addedCost", { cost: format(s.addedCost) })}` : "";
    lines.push(t("fix.batterySame", { unitsTotal: s.unitsTotal, series: s.series, parallel: s.parallel, unitsAdd: s.unitsAdd }) + cost);
  }
  if (battery?.lifepo4) {
    const l = battery.lifepo4;
    lines.push(t("fix.batteryLifepo4", { unitsTotal: l.unitsTotal, volts: format(l.volts), ah: format(l.ah) }));
  }
  if (panels) {
    const cost = panels.addedCost ? ` ${t("fix.addedCost", { cost: format(panels.addedCost) })}` : "";
    lines.push(t("fix.panels", { total: panels.total, panelWatts: format(panels.panelWatts), add: panels.add }) + cost);
  }
  return lines;
}
