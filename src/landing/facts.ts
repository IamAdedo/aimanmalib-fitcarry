// "Why it matters" and "Data we use" on the landing page. Every figure is worked out here from the data files the check
// itself uses (data/access.json for electricity at home, data/household-study.json for one survey of solar homes, data/fuel.json, data/generators.json, data/irradiance, data/appliances.json); config/landing.json only
// picks the city and generator size; the caller passes that city's NASA POWER source line (read from disk on the server). Nothing is typed into the page by hand, so a data refresh moves the page with it.
import fuelData from "@data/fuel.json";
import generatorsData from "@data/generators.json";
import accessData from "@data/access.json";
import studyData from "@data/household-study.json";
import type { Catalog } from "@/check/catalog";

export interface LandingFacts {
  access: { withoutMillions: number; percentWithout: number; year: number; publisher: string; source: string };
  petrol: { nairaPerLitre: number; period: string; publisher: string; source: string };
  generator: { kva: number; litresPerHour: number; nairaPerHour: number; models: number; source: string };
  season: { city: string; monthly: number[]; dullMonth: number; brightMonth: number; dropPercent: number; source: string; years: string };
  study: {
    sample: number;
    place: string;
    fieldwork: { from: string; to: string };
    capacityPercent: number;
    anyProblemPercent: number;
    authors: string[];
    journal: string;
    year: number;
    source: string;
  };
  counts: { cities: number; appliances: number };
}

export interface FactInputs {
  cityId: string;
  generatorKva: number;
}

/** The month (0-11) with the lowest and highest value; ties go to the earlier month. */
export function extremes(monthly: readonly number[]): { low: number; high: number } {
  let low = 0;
  let high = 0;
  monthly.forEach((v, i) => {
    if (v < (monthly[low] ?? v)) low = i;
    if (v > (monthly[high] ?? v)) high = i;
  });
  return { low, high };
}

/** "2001–2025" out of NASA POWER's period line; empty when the line names no years. */
export function yearsOf(period: string): string {
  const years = period.match(/\b(19|20)\d{2}\b/g);
  return years && years.length >= 2 ? `${years[0]}–${years[years.length - 1]}` : (years?.[0] ?? "");
}

export function landingFacts(catalog: Catalog, inputs: FactInputs, irradianceSource: { source: string; period: string }): LandingFacts {
  const city = catalog.cities.find((c) => c.id === inputs.cityId) ?? catalog.cities.find((c) => c.id === catalog.defaultCityId);
  if (!city) throw new Error(`landing facts: no sunshine data for ${inputs.cityId}`);
  const { low, high } = extremes(city.psh);
  const litresPerHour = inputs.generatorKva * catalog.generator.litresPerHourPerKva;
  const price = fuelData.petrol.exact ?? catalog.petrol.nairaPerLitre;
  const percentWithout = 100 - accessData.percentWithAccess;
  return {
    access: {
      withoutMillions: Math.round((accessData.population * percentWithout) / 100 / 1e6),
      percentWithout: Math.round(percentWithout * 10) / 10,
      year: accessData.year,
      publisher: accessData.publisher,
      source: accessData.source,
    },
    petrol: { nairaPerLitre: price, period: catalog.petrol.period, publisher: catalog.petrol.publisher, source: fuelData.petrol.report ?? catalog.petrol.source },
    generator: {
      kva: inputs.generatorKva,
      litresPerHour,
      nairaPerHour: litresPerHour * catalog.petrol.nairaPerLitre,
      models: generatorsData.models.length,
      source: generatorsData.models[0]?.source ?? "",
    },
    season: {
      city: city.name,
      monthly: [...city.psh],
      dullMonth: low,
      brightMonth: high,
      dropPercent: Math.round((1 - (city.psh[low] ?? 0) / (city.psh[high] || 1)) * 100),
      source: irradianceSource.source,
      years: yearsOf(irradianceSource.period),
    },
    study: {
      sample: studyData.sample,
      place: studyData.place,
      fieldwork: { ...studyData.fieldwork },
      capacityPercent: studyData.capacityComplaintPercent,
      anyProblemPercent: studyData.anyProblemPercent,
      authors: [...studyData.authors],
      journal: studyData.journal,
      year: Number(studyData.published.slice(0, 4)),
      source: studyData.source,
    },
    counts: { cities: catalog.cities.length, appliances: catalog.appliances.length },
  };
}
