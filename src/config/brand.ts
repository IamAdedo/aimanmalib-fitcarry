import type { CSSProperties } from "react";
import brand from "@config/brand.json";

/**
 * Exposes config/brand.json colours as CSS custom properties: --color-<name> (what components read), --brand-<name>
 * (the same light values, fixed, for parts that keep them in a dark scheme) and --dark-<name> (the dark sheet set that
 * globals.css swaps in under prefers-color-scheme: dark, ADR 0033).
 */
export function brandStyle(): CSSProperties {
  const vars: Record<string, string> = {};
  for (const [name, value] of Object.entries(brand.color)) {
    vars[`--color-${name}`] = value;
    vars[`--brand-${name}`] = value;
  }
  for (const [name, value] of Object.entries(brand.dark)) vars[`--dark-${name}`] = value;
  return vars as CSSProperties;
}

export const brandColors = brand.color;
export const darkColors = brand.dark;
