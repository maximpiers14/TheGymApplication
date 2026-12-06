import { useRef, useState } from "react";
import { formatDate } from "../utils/format";
import { niceScale } from "./charts/scale";

// Line chart of one value over time. Tap or hover to see a point; arrow keys work too.
const W = 340;
const H = 180;
const PAD = { left: 38, right: 14, top: 24, bottom: 26 };
const LINE_COLOR = "#1fae57"; // validated for contrast on the dark surface
const OTHER_COLOR = "#b07cff"; // other cable station: hollow dots

// points: [{ date, value, other?, note? }]. "other" points (a cable on another station than the
// base) are drawn as hollow dots, not part of the line; mainLabel/otherLabel name them in a legend.
export default function ProgressChart({ points, unit, label, mainLabel = null, otherLabel = null }) {
  const svgRef = useRef(null);
  const [active, setActive] = useState(null);

  // points: [{ date, value }], oldest first
  const minX = points[0].date;
  const maxX = points[points.length - 1].date;
  const values = points.map((p) => p.value);
  const [lo, hi, ticks] = niceScale(Math.min(...values), Math.max(...values));

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (d) => PAD.left + (maxX === minX ? plotW / 2 : ((d - minX) / (maxX - minX)) * plotW);
  const y = (v) => PAD.top + plotH - ((v - lo) / (hi - lo)) * plotH;

  const main = points.filter((p) => !p.other);
  const hasOther = main.length < points.length;
  const path = main.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");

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
  const last = main[main.length - 1] ?? points[points.length - 1];
  const lastIndex = points.indexOf(last);
  const tipLeft = point ? Math.min(85, Math.max(15, (x(point.date) / W) * 100)) : 0;

  return (
    <div className="chart">
      {point && (
        <div className="chart-tooltip" style={{ left: `${tipLeft}%` }}>
          <strong>{fmt(point.value)} {unit}{point.note ? ` · ${point.note}` : ""}</strong>
          <span>{formatDate(point.date, { day: "numeric", month: "short", year: "numeric" })}</span>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        role="img"
        aria-label={`${label} over time, from ${fmt(points[0].value)} to ${fmt(points[points.length - 1].value)} ${unit}`}
        tabIndex={0}
        onPointerMove={nearest}
        onPointerDown={nearest}
        onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        onKeyDown={handleKey}
        onBlur={() => setActive(null)}
      >
        {/* Recessive grid + y labels */}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#2c2c2c" strokeWidth="1" />
            <text x={PAD.left - 6} y={y(t)} fill="#888" fontSize="10" textAnchor="end" dominantBaseline="middle">
              {fmt(t)}
            </text>
          </g>
        ))}
        {/* First and last date */}
        <text x={x(minX)} y={H - 6} fill="#888" fontSize="10" textAnchor={points.length > 1 ? "start" : "middle"}>
          {formatDate(minX, { day: "numeric", month: "short" })}
        </text>
        {points.length > 1 && (
          <text x={x(maxX)} y={H - 6} fill="#888" fontSize="10" textAnchor="end">
            {formatDate(maxX, { day: "numeric", month: "short" })}
          </text>
        )}

        {/* Crosshair */}
        {point && (
          <line x1={x(point.date)} x2={x(point.date)} y1={PAD.top} y2={PAD.top + plotH} stroke="#666" strokeWidth="1" />
        )}

        <path d={path} fill="none" stroke={LINE_COLOR} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (p.other ? (
          <circle key={i} cx={x(p.date)} cy={y(p.value)} r={i === active ? 6 : 4.5}
            fill="#1a1a1a" stroke={OTHER_COLOR} strokeWidth="2" />
        ) : (
          <circle key={i} cx={x(p.date)} cy={y(p.value)} r={i === active ? 6 : 4}
            fill={LINE_COLOR} stroke="#1a1a1a" strokeWidth="2" />
        )))}
        {/* Latest value, labelled directly (hidden while the tooltip shows it) */}
        {active !== lastIndex && (
          <text x={x(last.date)} y={y(last.value) - 11} fill="#eee" fontSize="11" fontWeight="700"
            stroke="#111" strokeWidth="3" paintOrder="stroke" strokeLinejoin="round"
            textAnchor={points.length > 1 ? "end" : "middle"}>
            {fmt(last.value)}
          </text>
        )}
      </svg>
      {hasOther && mainLabel && (
        <div className="chart-legend">
          <span><i className="legend-dot" style={{ background: LINE_COLOR }} />{mainLabel}</span>
          <span><i className="legend-dot" style={{ border: `2px solid ${OTHER_COLOR}` }} />{otherLabel} (not counted)</span>
        </div>
      )}
    </div>
  );
}

const fmt = (n) => String(Math.round(n * 10) / 10);
