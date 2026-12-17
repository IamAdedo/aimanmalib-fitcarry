// "One night" in "Why it matters" (ADR 0054): one bar per line of src/landing/night.ts on a shared dusk-to-dawn scale. The
// hours the batteries carry are sun; the hours left to the generator are ink, with the petrol they cost beside the name.
// A half sun sets at dusk and rises at dawn under the bars. Copy from messages landing.why.night.*.
import type { NightFacts, NightLine } from "@/landing/night";

type T = (key: string, params?: Record<string, string | number>) => string;

// The bar is drawn 240 units wide and stretched to its column; strokes keep their width (non-scaling-stroke).
const W = 240;
const H = 18;

function HalfSun() {
  return (
    <svg className="onenight__sun" viewBox="0 0 24 13" aria-hidden="true">
      <path d="M2 12a10 10 0 0 1 20 0Z" />
      <line x1="0" x2="24" y1="12.25" y2="12.25" />
    </svg>
  );
}

export function NightBars({
  night,
  t,
  hours,
  naira,
  lineName,
  note,
}: {
  night: NightFacts;
  t: T;
  hours: (n: number) => string;
  naira: (n: number) => string;
  lineName: (line: NightLine) => string;
  /** The cost assumptions, shown under the bars. */
  note: string;
}) {
  const scale = night.scaleHours || 1;
  return (
    <figure className="onenight">
      <ul className="onenight__lines">
        {night.lines.map((line) => {
          const name = lineName(line);
          const params = { battery: hours(line.batteryHours), generator: hours(line.generatorHours), hours: hours(line.nightHours), naira: naira(line.naira) };
          const split =
            line.id === "generator"
              ? t("landing.why.night.allGenerator", params)
              : line.generatorHours === 0
                ? t("landing.why.night.allBattery", params)
                : t("landing.why.night.split", params);
          const cost = line.naira > 0 ? t("landing.why.night.cost", params) : t("landing.why.night.noCost");
          const battery = (line.batteryHours / scale) * W;
          const generator = (line.generatorHours / scale) * W;
          return (
            <li className={`onenight__line${line.id === "generator" ? " onenight__line--generator" : ""}`} key={line.id}>
              <p className="onenight__name">{name}</p>
              <p className="onenight__cost">{cost}</p>
              <svg className="onenight__bar" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${name}: ${split}. ${cost}.`}>
                <rect className="onenight__track" x={0} y={0} width={W} height={H} />
                {battery > 0 ? <rect className="onenight__battery" x={0} y={0} width={battery} height={H} /> : null}
                {generator > 0 ? <rect className="onenight__generator" x={battery} y={0} width={generator} height={H} /> : null}
                {Array.from({ length: Math.max(0, Math.floor(scale) - 1) }, (_, i) => (
                  <line className="onenight__hour" key={i} x1={((i + 1) / scale) * W} x2={((i + 1) / scale) * W} y1={0} y2={H} />
                ))}
              </svg>
              <p className="onenight__split">{split}</p>
            </li>
          );
        })}
      </ul>
      <div className="onenight__axis" aria-hidden="true">
        <span className="onenight__end">
          <HalfSun />
          {t("landing.why.night.dusk")}
        </span>
        <span className="onenight__end">
          {t("landing.why.night.dawn")}
          <HalfSun />
        </span>
      </div>
      <figcaption className="onenight__note">{note}</figcaption>
    </figure>
  );
}
