// "One night" in "Why it matters" (ADR 0054): how many hours of the night each configured made-up sample's batteries
// carry, worked out by the engine's own night-battery check, and the petrol bill for the hours left to the generator,
// priced at the ledger's generator hour (facts.generator.nairaPerHour: the configured generator at half load, the dated
// petrol price). The first line is the generator alone for a whole night of the check's default length. config/landing.json
// night.samples picks the samples; nothing here is typed by hand, so a rule, sample or price change moves the figure.
import landing from "@config/landing.json";
import type { Catalog } from "@/check/catalog";
import { toEngineInput } from "@/check/draft";
import { sampleDraft } from "@/check/samples";
import { defaultRules, runCheck, type Rules, type Verdict } from "@/engine";
import type { LandingFacts } from "./facts";

export interface NightLine {
  /** "generator" for the generator alone, else the sample's id. */
  id: string;
  verdict: Verdict | null;
  nightHours: number;
  /** Hours the batteries carry, never more than the night. */
  batteryHours: number;
  generatorHours: number;
  /** Petrol for the generator hours, in naira. */
  naira: number;
}

export interface NightFacts {
  lines: NightLine[];
  /** The longest night drawn: the scale every line shares. */
  scaleHours: number;
  nairaPerHour: number;
  kva: number;
}

export const nightConfig = landing.night;

function line(id: string, verdict: Verdict | null, nightHours: number, batteryHours: number, nairaPerHour: number): NightLine {
  const carried = Math.min(Math.max(batteryHours, 0), nightHours);
  const generatorHours = nightHours - carried;
  return { id, verdict, nightHours, batteryHours: carried, generatorHours, naira: generatorHours * nairaPerHour };
}

/** The generator-only night, then one line per configured sample that exists and has a battery the check could size. */
export function nightFacts(
  catalog: Catalog,
  generator: LandingFacts["generator"],
  samples: readonly string[] = nightConfig.samples,
  rules: Rules = defaultRules,
): NightFacts {
  const defaultNight = rules.inputs.nightHoursDefault;
  const lines: NightLine[] = [line("generator", null, defaultNight, 0, generator.nairaPerHour)];
  for (const id of samples) {
    const sample = catalog.samples.find((s) => s.id === id);
    if (!sample) continue;
    const result = runCheck(toEngineInput(sampleDraft(sample), catalog), rules);
    const { hours, nightHours } = result.checks.nightBattery.values;
    if (typeof hours !== "number" || typeof nightHours !== "number") continue;
    lines.push(line(id, result.verdict, nightHours, hours, generator.nairaPerHour));
  }
  return { lines, scaleHours: Math.max(...lines.map((l) => l.nightHours)), nairaPerHour: generator.nairaPerHour, kva: generator.kva };
}
