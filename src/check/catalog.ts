// What the check form offers: appliances, house presets, cities with their monthly sunshine, and the generator and
// fuel figures used to estimate running costs. Everything here is read from data/ and config/; nothing is fixed in code.
import appliancesData from "@data/appliances.json";
import generatorsData from "@data/generators.json";
import fuelData from "@data/fuel.json";
import citiesData from "@data/cities.json";
import presetsData from "@config/presets.json";
import panelPrices from "@data/harga/panel.json";
import batteryPrices from "@data/harga/battery.json";
import inverterPrices from "@data/harga/inverter.json";
import rules from "@config/rules.json";
import type { Chemistry, Load, PriceBand, PricedCategory, ProtectionKind } from "@/engine";
import { buildPriceBands, type PriceListingFile, type PriceSources } from "./price-bands";
import type { Sample } from "./samples";
import type { RealPair } from "./pairs";

/** The dated shop listings behind the price check, one file per category. */
export const priceFiles = [panelPrices, batteryPrices, inverterPrices] as PriceListingFile[];

export interface Appliance {
  id: string;
  group: string;
  watts: number;
  duty: number;
  class: Load["class"];
  motor: boolean;
  surge: number;
  defaultHours: { day: number; night: number };
}

export interface PresetLoad {
  id: string;
  qty: number;
  dayHours: number;
  nightHours: number;
}

export interface City {
  id: string;
  name: string;
  state: string;
  /** Peak sun hours, January..December (NASA POWER, all-sky surface irradiance). */
  psh: number[];
}

export interface Catalog {
  appliances: Appliance[];
  groups: string[];
  presets: { id: string; loads: PresetLoad[] }[];
  cities: City[];
  defaultCityId: string;
  generator: { litresPerHourPerKva: number; sizesKva: number[] };
  petrol: { nairaPerLitre: number; period: string; publisher: string; source: string };
  chemistries: Chemistry[];
  protectionKinds: ProtectionKind[];
  nightHoursDefault: number;
  grids: string[];
  /** Price ranges from dated public shop listings (data/harga), compared with the quote's own prices. */
  priceBands: Partial<Record<PricedCategory, PriceBand>>;
  priceSources: PriceSources | null;
  /** Made-up quotes for the "Try a made-up quote" buttons, in the order config/check.json lists them. */
  samples: Sample[];
  /** Real quotes from one seller, checked side by side for one home (config/check.json compare.realPairs, ADR 0059). */
  realPairs: RealPair[];
}

export const appliances: Appliance[] = appliancesData.appliances.map((a) => ({
  id: a.id,
  group: a.group,
  watts: a.watts,
  duty: a.duty,
  class: a.class as Load["class"],
  motor: a.motor,
  surge: a.surge,
  defaultHours: a.defaultHours,
}));

/** Builds the catalog from the data files plus a lookup for each city's monthly sunshine. */
export function buildCatalog(
  pshFor: (cityId: string) => number[] | null,
  defaultCityId: string,
  samples: Sample[] = [],
  realPairs: RealPair[] = [],
): Catalog {
  const prices = buildPriceBands(priceFiles, rules);
  const cities = citiesData.cities
    .map((c) => ({ id: c.id, name: c.name, state: c.state, psh: pshFor(c.id) }))
    .filter((c): c is City => Array.isArray(c.psh) && c.psh.length === 12)
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    appliances,
    groups: [...new Set(appliances.map((a) => a.group))],
    presets: presetsData.presets,
    cities,
    defaultCityId: cities.some((c) => c.id === defaultCityId) ? defaultCityId : (cities[0]?.id ?? ""),
    generator: { litresPerHourPerKva: generatorsData.litresPerHourPerKva, sizesKva: generatorsData.sizesKva },
    petrol: {
      nairaPerLitre: fuelData.petrol.nairaPerLitre,
      period: fuelData.petrol.period,
      publisher: fuelData.petrol.publisher,
      source: fuelData.petrol.source,
    },
    chemistries: Object.keys(rules.battery.depthOfDischarge) as Chemistry[],
    protectionKinds: rules.checks.safety.expected as ProtectionKind[],
    nightHoursDefault: rules.inputs.nightHoursDefault,
    grids: rules.inputs.gridOptions,
    priceBands: prices.bands,
    priceSources: prices.sources,
    samples: samples.filter((x) => cities.some((c) => c.id === x.cityId)),
    realPairs: realPairs.filter((p) => cities.some((c) => c.id === p.home.cityId)),
  };
}
