// Server only. Ask FitCarry's three tools (PRD 5.5, ADR 0006). Each one runs the deterministic engine or reads config;
// the model never computes a number itself. Schemas are strict (ADR 0004) and every input is checked again with zod.
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import rulesConfig from "@config/rules.json";
import { applyChange, type AskChange } from "@/check/change";
import type { Catalog } from "@/check/catalog";
import { toEngineInput, type Draft } from "@/check/draft";
import { runCheck, type CheckId, type EngineResult } from "@/engine";
import type { Locale } from "@/config/site";
import { translate } from "@/i18n/translate";

type Tool = Anthropic.Beta.Messages.BetaTool;

export const CHECK_IDS: CheckId[] = [
  "carry", "surge", "nightBattery", "panelsWorstMonth", "panelRatio", "voltage", "mppt", "safety", "warranty", "payback", "priceCheck",
];
const GRIDS = rulesConfig.inputs.gridOptions;
const CHANGED = ["inverter", "battery", "panel"] as const;
const nullable = (type: "number" | "integer") => ({ type: [type, "null"] });

/** Tool definitions; the appliance list comes from data/appliances.json so the model can only name known appliances. */
export function askTools(catalog: Catalog): Tool[] {
  const ids = catalog.appliances.map((a) => a.id);
  return [
    {
      name: "run_check",
      description:
        "Run the FitCarry engine again on the buyer's quote and home with one change applied, and return the new result " +
        "(verdict, every check with its numbers, and the fix). Use it for any 'what if' question. Fields you do not want to " +
        "change: empty list or null. Quantities are whole numbers.",
      strict: true,
      input_schema: {
        type: "object",
        additionalProperties: false,
        required: ["add_loads", "remove_loads", "set_night_hours", "set_grid", "change_items"],
        properties: {
          add_loads: {
            type: "array",
            description: "Appliances to add (or add more of).",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["appliance_id", "qty"],
              properties: { appliance_id: { type: "string", enum: ids }, qty: { type: "integer" } },
            },
          },
          remove_loads: { type: "array", description: "Appliances to remove entirely.", items: { type: "string", enum: ids } },
          set_night_hours: { ...nullable("number"), description: "Hours of night the battery must cover." },
          set_grid: { anyOf: [{ type: "string", enum: GRIDS }, { type: "null" }], description: "How often grid power is on." },
          change_items: {
            type: "array",
            description: "Change the quoted inverter, battery or panel line: new quantity, inverter kVA or panel watts.",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["category", "qty", "kva", "watts"],
              properties: {
                category: { type: "string", enum: [...CHANGED] },
                qty: nullable("integer"),
                kva: nullable("number"),
                watts: nullable("number"),
              },
            },
          },
        },
      },
    },
    {
      name: "suggest_fix",
      description: "Return what the engine says would make the current quote pass: a bigger inverter, more battery, more panels.",
      strict: true,
      input_schema: { type: "object", additionalProperties: false, required: [], properties: {} },
    },
    {
      name: "explain_rule",
      description: "Return how one check works: its thresholds from FitCarry's rules, how it is computed, and its current result.",
      strict: true,
      input_schema: {
        type: "object",
        additionalProperties: false,
        required: ["rule_id"],
        properties: { rule_id: { type: "string", enum: CHECK_IDS } },
      },
    },
  ];
}

const runCheckInput = z.strictObject({
  add_loads: z.array(z.strictObject({ appliance_id: z.string(), qty: z.number().int().min(1).max(50) })).max(10),
  remove_loads: z.array(z.string()).max(20),
  set_night_hours: z.number().min(0).max(24).nullable(),
  set_grid: z.enum(GRIDS as [string, ...string[]]).nullable(),
  change_items: z
    .array(
      z.strictObject({
        category: z.enum(CHANGED),
        qty: z.number().int().min(0).max(200).nullable(),
        kva: z.number().positive().max(200).nullable(),
        watts: z.number().positive().max(5000).nullable(),
      }),
    )
    .max(3),
});
const explainInput = z.strictObject({ rule_id: z.enum(CHECK_IDS as [CheckId, ...CheckId[]]) });

const round = (n: number) => Math.round(n * 100) / 100;
function rounded<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, (_k, v) => (typeof v === "number" ? round(v) : v))) as T;
}

/** The engine result as the model sees it: numbers rounded to 2 decimals (the guard checks against these same numbers). */
export function summary(result: EngineResult): Record<string, unknown> {
  const { pvKwh } = result.monthly;
  return rounded({
    verdict: result.verdict,
    checks: result.checks,
    fix: result.fix,
    energy: result.energy,
    worstMonthPvKwh: pvKwh.length ? Math.min(...pvKwh) : null,
  });
}

const CARD_OF: Partial<Record<CheckId, string>> = { panelsWorstMonth: "panels", panelRatio: "panels", mppt: "panels", warranty: "safety" };

export type ToolRun = { output: Record<string, unknown>; change: AskChange | null; error: boolean };

/** Runs one tool call. A bad input returns an error result for the model, never an exception. */
export function runTool(name: string, input: unknown, ctx: { draft: Draft; catalog: Catalog; locale: Locale }): ToolRun {
  const current = () => runCheck(toEngineInput(ctx.draft, ctx.catalog));
  if (name === "run_check") {
    const parsed = runCheckInput.safeParse(input);
    if (!parsed.success) return { output: { error: "invalid input" }, change: null, error: true };
    const p = parsed.data;
    const change: AskChange = {
      addLoads: p.add_loads.map((l) => ({ applianceId: l.appliance_id, qty: l.qty })),
      removeLoads: p.remove_loads,
      nightHours: p.set_night_hours,
      grid: p.set_grid as AskChange["grid"],
      items: p.change_items,
    };
    const result = runCheck(toEngineInput(applyChange(ctx.draft, change, ctx.catalog), ctx.catalog));
    return { output: { before: { verdict: current().verdict }, after: summary(result) }, change, error: false };
  }
  if (name === "suggest_fix") return { output: { fix: summary(current()).fix }, change: null, error: false };
  if (name === "explain_rule") {
    const parsed = explainInput.safeParse(input);
    if (!parsed.success) return { output: { error: "unknown rule" }, change: null, error: true };
    const id = parsed.data.rule_id;
    const thresholds = (rulesConfig.checks as Record<string, unknown>)[id] ?? null;
    const how = translate(ctx.locale, `how.${CARD_OF[id] ?? id}`);
    return { output: { rule_id: id, thresholds, how, current: rounded(current().checks[id]) }, change: null, error: false };
  }
  return { output: { error: "unknown tool" }, change: null, error: true };
}
