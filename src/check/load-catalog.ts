// Server only: reads data/irradiance from disk (traced into the standalone build by next.config.ts).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import checkConfig from "@config/check.json";
import { buildCatalog, type Catalog } from "./catalog";

let cached: Catalog | null = null;

function readPsh(cityId: string): number[] | null {
  if (!/^[a-z0-9_-]+$/.test(cityId)) return null;
  try {
    const file = JSON.parse(readFileSync(join(process.cwd(), "data", "irradiance", `${cityId}.json`), "utf8"));
    return Array.isArray(file.monthly) ? (file.monthly as number[]) : null;
  } catch {
    return null;
  }
}

/** Server-side catalog: the irradiance files are read once per process (they change only with a data refresh). */
export function loadCatalog(): Catalog {
  cached ??= buildCatalog(readPsh, checkConfig.defaultCity);
  return cached;
}
