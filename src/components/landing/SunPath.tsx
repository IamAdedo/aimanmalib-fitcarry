import type { CSSProperties } from "react";
import { sunPlace } from "@/landing/sunpath";

/** The head of one part of the sheet: a perforated tear line, the day's arc above it and the sun where it stands over
 *  this part (ADR 0055). Nothing when the part is not in config/landing.json sunpath; it then opens on a plain rule. */
export function SunPath({ id }: { id: string }) {
  const place = sunPlace(id);
  if (!place) return null;
  const style = { "--across": place.across.toFixed(4), "--up": place.up.toFixed(4) } as CSSProperties;
  return (
    <div className="sunpath" style={style} aria-hidden="true">
      <svg className="sunpath__arc" viewBox="0 0 100 10" preserveAspectRatio="none">
        <path d="M0 10Q50-10 100 10" />
      </svg>
      <span className="sunpath__sun" />
    </div>
  );
}
