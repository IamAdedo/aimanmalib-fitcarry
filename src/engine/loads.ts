import type { Load } from "./types";

/** Peak demand: every continuous load at once plus the single largest heavy load (heavy loads run one at a time). */
export function peakWatts(loads: Load[]): number {
  const continuous = loads.filter((l) => l.class === "continuous").reduce((s, l) => s + l.watts * l.qty, 0);
  const heavy = loads.filter((l) => l.class === "one_at_a_time" && l.qty > 0).map((l) => l.watts);
  return continuous + (heavy.length ? Math.max(...heavy) : 0);
}

/** Peak plus the largest extra starting draw of one motor (one motor starts at a time). */
export function surgeWatts(loads: Load[], peak: number): number {
  const extra = loads.filter((l) => l.motor && l.qty > 0).map((l) => l.watts * (l.surge - 1));
  return peak + (extra.length ? Math.max(0, ...extra) : 0);
}

/** Heavy loads the buyer would have to run one at a time (named in an installer question). */
export function heavyLoadIds(loads: Load[]): string[] {
  return loads.filter((l) => l.class === "one_at_a_time" && l.qty > 0).map((l) => l.id);
}

/** Daily energy in kWh, split into the night window (nightHours long) and the rest of the day. */
export function dailyEnergy(loads: Load[], idleWatts: number, nightHours: number): { day: number; night: number } {
  let day = idleWatts * (24 - nightHours);
  let night = idleWatts * nightHours;
  for (const l of loads) {
    day += l.watts * l.qty * l.duty * l.dayHours;
    night += l.watts * l.qty * l.duty * l.nightHours;
  }
  return { day: day / 1000, night: night / 1000 };
}
