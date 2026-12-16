import { SKY, type Sky, type SkyCity } from "@/story/sky";
import type { T } from "./types";

const GAP = 8;
type Place = { x: number; y: number; textAnchor: "start" | "middle" | "end"; dominantBaseline: "auto" | "central" | "hanging" };

/** Where a city's name sits beside its sun (config/story.json method.map.labels). */
const PLACES: Record<string, (c: SkyCity) => Place> = {
  left: (c) => ({ x: c.x - c.r - GAP, y: c.y, textAnchor: "end", dominantBaseline: "central" }),
  right: (c) => ({ x: c.x + c.r + GAP, y: c.y, textAnchor: "start", dominantBaseline: "central" }),
  above: (c) => ({ x: c.x, y: c.y - c.r - GAP, textAnchor: "middle", dominantBaseline: "auto" }),
  below: (c) => ({ x: c.x, y: c.y + c.r + GAP, textAnchor: "middle", dominantBaseline: "hanging" }),
  "above-left": (c) => ({ x: c.x + c.r, y: c.y - c.r - GAP, textAnchor: "end", dominantBaseline: "auto" }),
};

/** Every city as a sun at its real place on the night sky, sized by its dullest month; the same figures in a table. */
export function SkyMap({ sky, labels, months, t }: { sky: Sky; labels: Record<string, string>; months: string[]; t: T }) {
  const cities = sky.cities.length;
  return (
    <figure className="sky">
      <svg className="sky__map" viewBox={`0 0 ${SKY.width} ${SKY.height}`} role="img" aria-label={t("method.sky.alt", { cities })}>
        <g className="sky__suns">
          {sky.cities.map((c) => (
            <circle key={c.id} cx={c.x} cy={c.y} r={c.r} />
          ))}
        </g>
        {sky.cities.map((c) => {
          const place = PLACES[labels[c.id] ?? ""];
          if (!place) return null;
          const { x, y, textAnchor, dominantBaseline } = place(c);
          return (
            <text className="sky__name" key={c.id} {...{ x, y, textAnchor, dominantBaseline }}>
              {c.name}
            </text>
          );
        })}
      </svg>
      <figcaption className="sky__caption">
        {t("method.sky.caption", {
          cities,
          dull: sky.dullest.name,
          low: sky.dullest.hours,
          dullMonth: months[sky.dullest.month] ?? "",
          bright: sky.brightest.name,
          high: sky.brightest.hours,
          brightMonth: months[sky.brightest.month] ?? "",
        })}
      </figcaption>
      <details className="sky__more">
        <summary>{t("method.sky.table", { cities })}</summary>
        <table className="figures">
          <thead>
            <tr>
              <th scope="col">{t("method.sky.city")}</th>
              <th scope="col">{t("method.sky.month")}</th>
              <th scope="col">{t("method.sky.hours")}</th>
            </tr>
          </thead>
          <tbody>
            {sky.cities.map((c) => (
              <tr key={c.id}>
                <th scope="row">{c.name}</th>
                <td>{months[c.month]}</td>
                <td>{c.hours.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="sky__note">{t("method.sky.note")}</p>
      </details>
    </figure>
  );
}
