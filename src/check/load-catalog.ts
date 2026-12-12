// Server only: reads data/irradiance and data/samples from disk (traced into the standalone build by next.config.ts).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import checkConfig from "@config/check.json";
import { buildCatalog, type Catalog } from "./catalog";
import { asSample, type Sample } from "./samples";

let cached: Catalog | null = null;

function readJson(dir: string, id: string): unknown {
  if (!/^[a-z0-9_-]+$/.test(id)) return null;
  try {
    return JSON.parse(readFileSync(join(process.cwd(), "data", dir, `${id}.json`), "utf8"));
  } catch {
    return null;
  }
}

function readPsh(cityId: string): number[] | null {
  const file = readJson("irradiance", cityId) as { monthly?: unknown } | null;
  return file && Array.isArray(file.monthly) ? (file.monthly as number[]) : null;
}

/** The sample quotes config/check.json lists; a missing or malformed file is skipped, not fatal. */
export function readSamples(ids: readonly string[] = checkConfig.samples): Sample[] {
  return ids.map((id) => asSample(readJson("samples", id), id)).filter((s): s is Sample => s !== null);
}

/** Server-side catalog: the data files are read once per process (they change only with a data refresh). */
export function loadCatalog(): Catalog {
  cached ??= buildCatalog(readPsh, checkConfig.defaultCity, readSamples());
  return cached;
}

/** Where a city's sunshine figures came from (the NASA POWER request and its averaging period), for source links. */
export function readIrradianceSource(cityId: string): { source: string; period: string } {
  const file = readJson("irradiance", cityId) as { source?: unknown; period?: unknown } | null;
  return {
    source: typeof file?.source === "string" ? file.source : "https://power.larc.nasa.gov/",
    period: typeof file?.period === "string" ? file.period : "",
  };
}
