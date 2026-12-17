// "Data we use": one sun per place the check has sunshine for, on a strip from the dimmest yearly average to the
// brightest (src/landing/sunshine.ts). Suns that would overlap stack upwards. The configured city is drawn outlined, like
// the result page's marked month; the two ends carry their value. Copy from messages landing.data.strip*.
import { stackLevels, type SunStripFacts } from "@/landing/sunshine";

type T = (key: string, params?: Record<string, string | number>) => string;

// 280 units across, like the year of sunshine: the narrowest column on a 320 px phone, so one unit is never under 1 px.
const W = 280;
const R = 6;
const PAD = R + 1;

export function SunStrip({ strip, t, format }: { strip: SunStripFacts; t: T; format: (n: number) => string }) {
  const span = strip.high.mean - strip.low.mean || 1;
  const xs = strip.places.map((p) => PAD + ((p.mean - strip.low.mean) / span) * (W - PAD * 2));
  const levels = stackLevels(xs, R * 2 + 1);
  const rows = Math.max(...levels) + 1;
  const base = rows * (R * 2 + 1) + 2;
  const H = base + 2;
  const marked = strip.places.find((p) => p.id === strip.marked);
  const params = {
    cities: strip.places.length,
    low: format(strip.low.mean),
    lowCity: strip.low.name,
    high: format(strip.high.mean),
    highCity: strip.high.name,
    marked: marked?.name ?? "",
    markedValue: marked ? format(marked.mean) : "",
  };
  const caption = t("landing.data.strip", params);
  return (
    <figure className="sunstrip">
      <svg className="sunstrip__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${caption} ${t("landing.data.stripEnds", params)}`}>
        <line className="sunstrip__base" x1={0} x2={W} y1={base} y2={base} />
        {strip.places.map((p, i) => (
          <circle
            className={`sunstrip__sun${p.id === strip.marked ? " sunstrip__sun--marked" : ""}`}
            key={p.id}
            cx={xs[i]}
            cy={base - R - 1 - (levels[i] ?? 0) * (R * 2 + 1)}
            r={p.id === strip.marked ? R - 1 : R}
          >
            <title>{`${p.name} ${format(p.mean)}`}</title>
          </circle>
        ))}
      </svg>
      <p className="sunstrip__ends" aria-hidden="true">
        <span>{t("landing.data.stripLow", params)}</span>
        <span>{t("landing.data.stripHigh", params)}</span>
      </p>
      <figcaption className="sunstrip__caption">
        {caption} {marked ? t("landing.data.stripMarked", params) : null}
      </figcaption>
    </figure>
  );
}
