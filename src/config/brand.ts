import type { CSSProperties } from "react";
import brand from "@config/brand.json";

/** Exposes config/brand.json colours as CSS custom properties (--color-night, --color-sun, ...). */
export function brandStyle(): CSSProperties {
  const vars: Record<string, string> = {};
  for (const [name, value] of Object.entries(brand.color)) vars[`--color-${name}`] = value;
  return vars as CSSProperties;
}

export const brandColors = brand.color;
