// Fetch NASA POWER monthly solar climatology for every city in data/cities.json and store one JSON file per
// city in data/irradiance/. Run once by hand (`npm run data:irradiance`); the app never calls NASA at runtime.
// Polite by design: one request per second, no retries in a loop, no API key needed.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type City = { id: string; name: string; lat: number; lon: number };

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"] as const;
const PARAMETER = "ALLSKY_SFC_SW_DWN";
const ENDPOINT = "https://power.larc.nasa.gov/api/temporal/climatology/point";
const DELAY_MS = 1000;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function pointUrl(lat: number, lon: number): string {
  const q = new URLSearchParams({
    parameters: PARAMETER,
    community: "RE",
    latitude: String(lat),
    longitude: String(lon),
    format: "JSON",
  });
  return `${ENDPOINT}?${q.toString()}`;
}

type PowerResponse = {
  properties: { parameter: Record<string, Record<string, number>> };
  header: { api: { name: string; version: string }; sources: string[]; range: string; fill_value: number };
  parameters: Record<string, { units: string; longname: string }>;
};

export function toRecord(city: City, body: PowerResponse, url: string, retrieved: string) {
  const values = body.properties.parameter[PARAMETER];
  if (!values) throw new Error(`${city.id}: response has no ${PARAMETER}`);
  const monthly = MONTHS.map((m) => {
    const v = values[m];
    if (typeof v !== "number" || v === body.header.fill_value) throw new Error(`${city.id}: missing ${m}`);
    return Math.round(v * 100) / 100;
  });
  const annual = values.ANN;
  if (typeof annual !== "number") throw new Error(`${city.id}: missing ANN`);
  return {
    city: city.id,
    lat: city.lat,
    lon: city.lon,
    parameter: PARAMETER,
    units: body.parameters[PARAMETER]?.units ?? "kW-hr/m^2/day",
    monthly,
    annual: Math.round(annual * 100) / 100,
    source: url,
    retrieved,
    api: `${body.header.api.name} ${body.header.api.version}`,
    dataSources: body.header.sources,
    period: body.header.range,
  };
}

async function main() {
  const only = process.argv[2];
  const { cities } = JSON.parse(await readFile(join(root, "data/cities.json"), "utf8")) as { cities: City[] };
  const outDir = join(root, "data/irradiance");
  await mkdir(outDir, { recursive: true });
  const retrieved = new Date().toISOString().slice(0, 10);
  for (const city of cities) {
    if (only && city.id !== only) continue;
    const url = pointUrl(city.lat, city.lon);
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`${city.id}: HTTP ${res.status}`);
    const record = toRecord(city, (await res.json()) as PowerResponse, url, retrieved);
    await writeFile(join(outDir, `${city.id}.json`), JSON.stringify(record, null, 2) + "\n");
    console.log(`${city.id}: JUL ${record.monthly[6]} ANN ${record.annual}`);
    await new Promise((r) => setTimeout(r, DELAY_MS));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
