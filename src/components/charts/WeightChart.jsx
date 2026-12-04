import { useRef, useState } from "react";
import { formatDate } from "../../utils/format";
import { niceScale } from "./scale";

// Body weight: a dot per weigh-in plus a 7-day average line. Tap/drag or use arrow keys to inspect.
const W = 340;
const H = 190;
const PAD = { left: 38, right: 16, top: 24, bottom: 26 };
const COLOR = "#1fae57";
const fmt = (n) => String(Math.round(n * 10) / 10);

export default function WeightChart({ points, start, end, unit }) {
  const svgRef = useRef(null);
  const [active, setActive] = useState(null);

  const values = points.flatMap((p) => [p.value, p.average]);
  const [lo, hi, ticks] = niceScale(Math.min(...values), Math.max(...values));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (t) => PAD.left + (end === start ? plotW / 2 : ((t - start) / (end - start)) * plotW);
  const y = (v) => PAD.top + plotH - ((v - lo) / (hi - lo)) * plotH;

  const trendPath = points
    .map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.average).toFixed(1)}`)
    .join(" ");

  function nearest(event) {
    const rect = svgRef.current.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * W;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(x(p.date) - px) < Math.abs(x(points[best].date) - px)) best = i;
    });
    setActive(best);
  }

  function handleKey(event) {
    if (event.key === "ArrowRight") setActive((a) => Math.min(points.length - 1, (a ?? -1) + 1));
    else if (event.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? points.length) - 1));
    else return;
    event.preventDefault();
  }

  const point = active != null ? points[active] : null;
  const last = points[points.length - 1];
  const tipLeft = point ? Math.min(82, Math.max(18, (x(point.date) / W) * 100)) : 0;

  return (
    <div className="chart">
      <div className="legend" aria-hidden="true">
        <span><svg width="10" height="10"><circle cx="5" cy="5" r="4" fill={COLOR} fillOpacity="0.6" /></svg> Weigh-in</span>
        <span><svg width="16" height="10"><line x1="1" x2="15" y1="5" y2="5" stroke={COLOR} strokeWidth="2" strokeLinecap="round" /></svg> 7-day average</span>
      </div>
      {point && (
        <div className="chart-tooltip" style={{ left: `${tipLeft}%` }}>
          <strong>{fmt(point.value)} {unit}</strong>
          <span>avg {fmt(point.average)} {unit}</span>
          <span>{formatDate(point.date, { weekday: "short", day: "numeric", month: "short" })}</span>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        role="img"
        aria-label={`Body weight: latest ${fmt(last.value)} ${unit}, 7-day average ${fmt(last.average)} ${unit}`}
        tabIndex={0}
        onPointerMove={nearest}
        onPointerDown={nearest}
        onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        onKeyDown={handleKey}
        onBlur={() => setActive(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#2c2c2c" />
            <text x={PAD.left - 6} y={y(t)} fill="#9c9c9c" fontSize="10" textAnchor="end" dominantBaseline="middle">{fmt(t)}</text>
          </g>
        ))}
        <text x={PAD.left} y={H - 6} fill="#9c9c9c" fontSize="10">{formatDate(start, { day: "numeric", month: "short" })}</text>
        <text x={W - PAD.right} y={H - 6} fill="#9c9c9c" fontSize="10" textAnchor="end">{formatDate(end, { day: "numeric", month: "short" })}</text>

        {point && <line x1={x(point.date)} x2={x(point.date)} y1={PAD.top} y2={PAD.top + plotH} stroke="#666" />}

        {points.map((p, i) => (
          <circle key={p.key} cx={x(p.date)} cy={y(p.value)} r={i === active ? 5.5 : 4}
            fill={COLOR} fillOpacity={i === active ? 1 : 0.6} stroke="#111" strokeWidth="2" />
        ))}
        {points.length > 1 && (
          <path d={trendPath} fill="none" stroke={COLOR} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        )}

        {active !== points.length - 1 && (
          <text x={Math.min(x(last.date), W - PAD.right)} y={y(last.average) - 10} fill="#efefef" fontSize="11"
            fontWeight="700" textAnchor="end" stroke="#111" strokeWidth="3" paintOrder="stroke" strokeLinejoin="round">
            {fmt(last.average)}
          </text>
        )}
      </svg>
    </div>
  );
}
