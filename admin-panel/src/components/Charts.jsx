import { useState } from "react";

const W = 600;
const H = 180;
const PAD = { l: 32, r: 8, t: 8, b: 22 };

const niceMax = (m) => {
  if (m <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(m));
  return Math.ceil(m / p) * p;
};

const shortDate = (d) => {
  const [, m, day] = String(d).split("-");
  return `${day}/${m}`;
};

/**
 * Stacked bar chart per day. series: [{ key, label, color }]; data: [{ date, [key]: number }]
 * mode "stack" stacks all series; mode "overlay" draws the later series in front of the first (e.g. total vs completed).
 */
export function BarChart({ data, series, mode = "stack", title }) {
  const [hover, setHover] = useState(null);
  const total = (d) => (mode === "stack" ? series.reduce((a, s) => a + (d[s.key] || 0), 0) : d[series[0].key] || 0);
  const max = niceMax(Math.max(0, ...data.map(total)));
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const step = innerW / Math.max(data.length, 1);
  const bw = Math.max(2, step * 0.7);
  const y = (v) => PAD.t + innerH - (v / max) * innerH;
  const ticks = [0, max / 2, max];
  const labelEvery = Math.ceil(data.length / 8);
  const active = hover != null ? data[hover] : null;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
            {s.label}
          </span>
        ))}
        <span className="ml-auto min-h-4 text-gray-700" aria-live="polite">
          {active && `${active.date}: ${series.map((s) => `${s.label} ${active[s.key] || 0}`).join(", ")}`}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="h-auto w-full">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="#e5e7eb" strokeWidth="1" />
            <text x={PAD.l - 4} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#6b7280">
              {Math.round(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = PAD.l + i * step + (step - bw) / 2;
          let acc = 0;
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={PAD.l + i * step} y={PAD.t} width={step} height={innerH} fill={hover === i ? "#f3f4f6" : "transparent"} />
              {series.map((s, si) => {
                const v = d[s.key] || 0;
                if (!v) return null;
                if (mode === "stack") {
                  const top = y(acc + v);
                  const h = y(acc) - top;
                  acc += v;
                  return <rect key={s.key} x={x} y={top} width={bw} height={h} fill={s.color} />;
                }
                const inset = si * Math.min(3, bw / 4);
                return <rect key={s.key} x={x + inset} y={y(v)} width={bw - inset * 2} height={y(0) - y(v)} fill={s.color} />;
              })}
              {i % labelEvery === 0 && (
                <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="#6b7280">
                  {shortDate(d.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Date</th>
            {series.map((s) => (
              <th key={s.key}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{d.date}</td>
              {series.map((s) => (
                <td key={s.key}>{d[s.key] || 0}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
