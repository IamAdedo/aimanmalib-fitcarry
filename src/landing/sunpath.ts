// Where the sun stands over each part of the sheet (config/landing.json sunpath, ADR 0055).
import landing from "@config/landing.json";

/** across: 0 at the left edge to 1 at the right; up: 0 on the tear line to 1 at the top of the arc. */
export type SunPlace = { across: number; up: number };

/** The parts are spaced evenly between sunrise and sunset, so the first part never starts on the line and the last
 *  never ends on it. The arc is the parabola the drawing traces (a quadratic curve through both ends and the top). */
export function sunPlace(id: string, chapters: readonly string[] = landing.sunpath.chapters): SunPlace | null {
  const i = chapters.indexOf(id);
  if (i < 0) return null;
  const across = (i + 1) / (chapters.length + 1);
  return { across, up: 1 - (1 - 2 * across) ** 2 };
}
