import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import cities from "../data/cities.json";
import appliances from "../data/appliances.json";
import generators from "../data/generators.json";
import fuel from "../data/fuel.json";
import rules from "@config/rules.json";
import presets from "@config/presets.json";
import en from "@messages/en.json";
import ms from "@messages/ms.json";
import { pointUrl, toRecord } from "../scripts/fetch-irradiance";

// These tests lock the SHAPE and provenance of the data files, not the figures an operator may refresh.
const root = fileURLToPath(new URL("..", import.meta.url));
const irradianceDir = join(root, "data/irradiance");
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function expectProvenance(row: { source: string; retrieved: string }) {
  expect(new URL(row.source).protocol).toBe("https:");
  expect(row.retrieved).toMatch(ISO_DATE);
}

type Irradiance = { city: string; monthly: number[]; annual: number; source: string; retrieved: string };
const readIrradiance = (id: string): Irradiance =>
  JSON.parse(readFileSync(join(irradianceDir, `${id}.json`), "utf8")) as Irradiance;

describe("data/cities.json", () => {
  it("lists 37 cities (36 state capitals and Abuja) with unique ids, one per state", () => {
    expect(cities.cities).toHaveLength(37);
    expect(new Set(cities.cities.map((c) => c.id)).size).toBe(37);
    expect(new Set(cities.cities.map((c) => c.state)).size).toBe(37);
  });

  it("keeps every coordinate inside Nigeria and names its source", () => {
    for (const c of cities.cities) {
      expect(c.lat).toBeGreaterThan(4);
      expect(c.lat).toBeLessThan(14);
      expect(c.lon).toBeGreaterThan(2.5);
      expect(c.lon).toBeLessThan(15);
      expectProvenance(c);
    }
  });
});

describe("data/irradiance", () => {
  it("has exactly one file per city", () => {
    const files = readdirSync(irradianceDir).filter((f) => f.endsWith(".json")).sort();
    expect(files).toEqual(cities.cities.map((c) => `${c.id}.json`).sort());
  });

  it("stores 12 positive monthly values and an annual value for every city", () => {
    for (const c of cities.cities) {
      const r = readIrradiance(c.id);
      expect(r.city).toBe(c.id);
      expect(r.monthly).toHaveLength(12);
      for (const v of r.monthly) expect(v).toBeGreaterThan(0);
      expect(r.annual).toBeGreaterThanOrEqual(Math.min(...r.monthly));
      expect(r.annual).toBeLessThanOrEqual(Math.max(...r.monthly));
      expect(r.source).toContain("power.larc.nasa.gov");
      expectProvenance(r);
    }
  });

  it("matches the Lagos figures measured when the product was specified (July 3.82, year 4.59)", () => {
    const lagos = readIrradiance("lagos");
    expect(lagos.monthly[6]).toBeCloseTo(3.82, 2);
    expect(lagos.annual).toBeCloseTo(4.59, 2);
  });
});

describe("scripts/fetch-irradiance.ts", () => {
  const body = {
    properties: {
      parameter: {
        ALLSKY_SFC_SW_DWN: {
          JAN: 4.9169, FEB: 4.7887, MAR: 4.9822, APR: 5.0297, MAY: 4.6766, JUN: 3.9456,
          JUL: 3.8198, AUG: 4.11, SEP: 4.1983, OCT: 4.6517, NOV: 5.0242, DEC: 4.9637, ANN: 4.5914,
        },
      },
    },
    header: { api: { name: "POWER Climatology API", version: "v2.10.2" }, sources: ["SYN1DEG"], range: "2001-2025", fill_value: -999 },
    parameters: { ALLSKY_SFC_SW_DWN: { units: "kW-hr/m^2/day", longname: "All Sky Surface Shortwave Downward Irradiance" } },
  };

  it("asks for the renewable-energy community and the all-sky parameter", () => {
    const url = new URL(pointUrl(6.4561, 3.3936));
    expect(url.searchParams.get("community")).toBe("RE");
    expect(url.searchParams.get("parameters")).toBe("ALLSKY_SFC_SW_DWN");
  });

  it("rounds values and keeps the response header", () => {
    const r = toRecord({ id: "x", name: "X", lat: 1, lon: 2 }, body, "https://power.larc.nasa.gov/x", "2026-12-12");
    expect(r.monthly[6]).toBe(3.82);
    expect(r.annual).toBe(4.59);
    expect(r.api).toBe("POWER Climatology API v2.10.2");
  });

  it("refuses a response with a fill value", () => {
    const bad = structuredClone(body);
    bad.properties.parameter.ALLSKY_SFC_SW_DWN.MAR = -999;
    expect(() => toRecord({ id: "x", name: "X", lat: 1, lon: 2 }, bad, "https://x.test", "2026-12-12")).toThrow(/MAR/);
  });
});

describe("data/appliances.json", () => {
  const ids = appliances.appliances.map((a) => a.id);

  it("has unique ids and at least 24 appliances", () => {
    expect(ids.length).toBeGreaterThanOrEqual(24);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every appliance valid electrical fields and a source", () => {
    for (const a of appliances.appliances) {
      expect(a.watts).toBeGreaterThan(0);
      expect(a.duty).toBeGreaterThan(0);
      expect(a.duty).toBeLessThanOrEqual(1);
      expect(["continuous", "one_at_a_time"]).toContain(a.class);
      expect(a.surge).toBeGreaterThanOrEqual(1);
      if (!a.motor) expect(a.surge).toBe(1);
      expect(a.defaultHours.day + a.defaultHours.night).toBeLessThanOrEqual(24);
      expect(a.readAs.length).toBeGreaterThan(0);
      expectProvenance(a);
    }
  });

  it("has an English and a Malay name for every appliance", () => {
    for (const id of ids) {
      expect(en.appliance[id as keyof typeof en.appliance]).toBeTruthy();
      expect(ms.appliance[id as keyof typeof ms.appliance]).toBeTruthy();
    }
  });
});

describe("config/presets.json", () => {
  const ids = new Set(appliances.appliances.map((a) => a.id));

  it("offers three presets, each naming only known appliances with sane hours", () => {
    expect(presets.presets).toHaveLength(3);
    for (const p of presets.presets) {
      expect(en.preset[p.id as keyof typeof en.preset]).toBeTruthy();
      for (const l of p.loads) {
        expect(ids.has(l.id)).toBe(true);
        expect(l.qty).toBeGreaterThan(0);
        expect(l.dayHours + l.nightHours).toBeLessThanOrEqual(24);
        expect(l.nightHours).toBeLessThanOrEqual(rules.inputs.nightHoursDefault);
      }
    }
  });
});

describe("data/generators.json and data/fuel.json", () => {
  it("draws on at least two manufacturers and stores the true median", () => {
    const makers = new Set(generators.models.map((m) => m.model.split(" ")[0]));
    expect(makers.size).toBeGreaterThanOrEqual(2);
    const ratios = generators.models.map((m) => m.tankL / m.hoursAtHalfLoad / m.kva).sort((a, b) => a - b);
    const mid = ratios.length / 2;
    const median = ratios.length % 2 ? ratios[Math.floor(mid)]! : (ratios[mid - 1]! + ratios[mid]!) / 2;
    expect(generators.litresPerHourPerKva).toBeCloseTo(median, 2);
    for (const m of generators.models) expectProvenance(m);
  });

  it("names the publisher, period and source of the default petrol price", () => {
    expect(fuel.petrol.nairaPerLitre).toBeGreaterThan(0);
    expect(fuel.petrol.period.length).toBeGreaterThan(0);
    expectProvenance(fuel.petrol);
  });
});

describe("config/rules.json", () => {
  it("orders every pass threshold above its tight threshold", () => {
    for (const c of [rules.checks.carry, rules.checks.nightBattery, rules.checks.panelsWorstMonth]) {
      expect(c.pass).toBeGreaterThan(c.tight);
      expect(c.tight).toBeGreaterThan(0);
    }
  });

  it("keeps every factor a share between 0 and 1", () => {
    const shares = [
      rules.inverter.powerFactor,
      rules.inverter.efficiency,
      rules.pv.performanceRatio,
      rules.checks.surge.tightShareOfCapacity,
      ...Object.values(rules.battery.depthOfDischarge),
      ...Object.values(rules.battery.roundTripEfficiency),
    ];
    for (const s of shares) {
      expect(s).toBeGreaterThan(0);
      expect(s).toBeLessThanOrEqual(1);
    }
  });

  it("uses the same battery chemistries for depth of discharge and round-trip efficiency", () => {
    expect(Object.keys(rules.battery.roundTripEfficiency).sort()).toEqual(Object.keys(rules.battery.depthOfDischarge).sort());
  });

  it("lists the inverter sizes in ascending order and a LiFePO4 unit for each system voltage", () => {
    const sizes = rules.fix.inverterSizesKva;
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
    for (const [, nominal] of rules.battery.voltageFamilies) {
      expect(nominal).toBeGreaterThan(0);
    }
    expect(Object.keys(rules.fix.lifepo4Unit).sort()).toEqual(["12", "24", "48"]);
  });

  it("names a downgrade grid option that exists", () => {
    expect(rules.inputs.gridOptions).toContain(rules.checks.panelsWorstMonth.gridDowngrade.grid);
    for (const g of rules.inputs.gridOptions) expect(en.grid[g as keyof typeof en.grid]).toBeTruthy();
  });
});
