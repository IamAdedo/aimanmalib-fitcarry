// Twelve bars of daily panel output against the household's daily need (ADR 0013): hand-written SVG plus the same
// numbers as a table. The dullest month is marked with its name, not only with colour.
type T = (key: string, params?: Record<string, string | number>) => string;

const W = 600;
const H = 240;
const PAD = { top: 16, right: 8, bottom: 28, left: 8 };

export function MonthChart({
  pv,
  need,
  worstMonth,
  monthNames,
  t,
  format,
}: {
  pv: number[];
  need: number;
  worstMonth: number | null;
  monthNames: string[];
  t: T;
  format: (n: number) => string;
}) {
  if (!pv.some((v) => v > 0)) return <p className="hint">{t("chart.none")}</p>;
  const top = Math.max(need, ...pv) * 1.12 || 1;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / 12;
  const barW = slot * 0.62;
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const needY = y(need);
  return (
    <figure className="chart">
      <figcaption className="chart__caption">{t("chart.lead")}</figcaption>
      <svg className="chart__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("chart.title")}>
        {pv.map((v, i) => {
          const x = PAD.left + i * slot + (slot - barW) / 2;
          const short = v < need;
          const isWorst = worstMonth === i + 1;
          return (
            <g key={i}>
              <rect
                className={`chart__bar${short ? " chart__bar--short" : ""}${isWorst ? " chart__bar--worst" : ""}`}
                x={x}
                y={y(v)}
                width={barW}
                height={Math.max(0, PAD.top + innerH - y(v))}
                rx={3}
              />
              <text className="chart__month" x={x + barW / 2} y={H - 8} textAnchor="middle">
                {monthNames[i]?.slice(0, 1)}
              </text>
            </g>
          );
        })}
        <line className="chart__need" x1={PAD.left} x2={W - PAD.right} y1={needY} y2={needY} />
      </svg>
      <div className="chart__legend">
        <span className="chart__key chart__key--need">{t("chart.need", { kwh: format(need) })}</span>
        {worstMonth ? (
          <span className="chart__key chart__key--worst">
            {t("chart.worst")}: {monthNames[worstMonth - 1]}
          </span>
        ) : null}
      </div>
      <details className="chart__table">
        <summary>{t("chart.table")}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{t("chart.month")}</th>
              <th scope="col">{t("chart.made")}</th>
              <th scope="col">{t("chart.needCol")}</th>
            </tr>
          </thead>
          <tbody>
            {pv.map((v, i) => (
              <tr key={i}>
                <th scope="row">{monthNames[i]}</th>
                <td>{format(v)}</td>
                <td>{format(need)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
