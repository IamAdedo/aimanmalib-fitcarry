// "Why it matters": the configured city's sunshine for each month of the year, drawn from the NASA POWER figures the
// check itself uses (facts.season.monthly), so the drop the ledger names can be seen. Bars start at zero; the dullest
// month is drawn like the result page's worst month (outlined), and it and the brightest month carry their value.
type T = (key: string, params?: Record<string, string | number>) => string;

// 280 units across: the narrowest column it sits in (320 px phone less its gutters), so one unit is never under 1 px.
const W = 280;
const H = 132;
const PAD = { top: 22, bottom: 22 };

export function SunYear({
  monthly,
  dull,
  bright,
  city,
  monthNames,
  format,
  t,
}: {
  monthly: number[];
  dull: number;
  bright: number;
  city: string;
  monthNames: string[];
  format: (n: number) => string;
  t: T;
}) {
  const top = Math.max(...monthly) || 1;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = W / monthly.length;
  const barW = slot * 0.64;
  const base = PAD.top + innerH;
  const caption = t("landing.why.season.chart", { city });
  const values = monthly.map((v, i) => `${monthNames[i]} ${format(v)}`).join(", ");
  return (
    <figure className="sunyear">
      <svg className="sunyear__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${caption}: ${values}`}>
        <line className="sunyear__base" x1={0} x2={W} y1={base} y2={base} />
        {monthly.map((v, i) => {
          const h = (v / top) * innerH;
          const x = i * slot + (slot - barW) / 2;
          const marked = i === dull || i === bright;
          return (
            <g key={i}>
              <rect className={`sunyear__bar${i === dull ? " sunyear__bar--dull" : ""}`} x={x} y={base - h} width={barW} height={h} rx={2.5} />
              {marked ? (
                <text className="sunyear__value" x={x + barW / 2} y={base - h - 6} textAnchor="middle">
                  {format(v)}
                </text>
              ) : null}
              <text className={`sunyear__month${marked ? " sunyear__month--marked" : ""}`} x={x + barW / 2} y={H - 5} textAnchor="middle">
                {monthNames[i]?.slice(0, 1)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sunyear__caption">{caption}</figcaption>
    </figure>
  );
}
