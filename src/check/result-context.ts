// What the result page shows around the engine result: the lead line, month names and source lines. Shared by the
// check flow and the read-only shared page (/s/<id>) so both read the same.
import type { Locale } from "@/config/site";
import type { Catalog, City } from "./catalog";
import type { Draft } from "./draft";

type T = (key: string, params?: Record<string, string | number>) => string;

export function monthNamesFor(locale: Locale): string[] {
  const f = new Intl.DateTimeFormat(locale === "ms" ? "ms-MY" : "en-NG", { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, m) => f.format(new Date(Date.UTC(2026, m, 15))));
}

export function cityOf(catalog: Catalog, draft: Draft): City | undefined {
  return catalog.cities.find((c) => c.id === draft.cityId) ?? catalog.cities[0];
}

/** "8 appliances in Lagos, 12 hours of night", with the made-up note when the form still holds a sample. */
export function resultLead(t: T, draft: Draft, city: City): string {
  const lead = t("check.result.lead", { loads: draft.loads.reduce((s, l) => s + l.qty, 0), city: city.name, nightHours: draft.nightHours });
  return draft.sampleId ? t("samples.resultLead", { lead }) : lead;
}

export function resultSources(t: T, catalog: Catalog, city: City) {
  return {
    sun: t("how.sourceSun", { city: city.name }),
    appliances: t("how.sourceAppliances"),
    petrol: t("how.sourcePetrol", { publisher: catalog.petrol.publisher, period: catalog.petrol.period }),
    rules: t("how.sourceRules"),
  };
}
