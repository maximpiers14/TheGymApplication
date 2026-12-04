import { useRef, useState } from "react";
import { formatDate } from "../../utils/format";
import { niceScale, shortNumber } from "./scale";

// Calories: one bar per day (or per week for long ranges), with an optional goal line.
const W = 340;
const H = 190;
const PAD = { left: 38, right: 16, top: 16, bottom: 26 };
const COLOR = "#338ced";

/** bars: [{ key, date (timestamp), value: number | null }], oldest first. */
export default function CaloriesChart({ bars, goal, weekly }) {
  const svgRef = useRef(null);
  const [active, setActive] = useState(null);

  const values = bars.map((b) => b.value ?? 0);
  const [, hi, ticks] = niceScale(0, Math.max(...values, goal ?? 0, 1), { fromZero: true });
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const base = PAD.top + plotH;
  const y = (v) => base - (v / hi) * plotH;

  const slot = plotW / bars.length;
  const gap = slot > 8 ? 2 : slot > 3 ? 1 : 0;
  const barW = Math.max(1, slot - gap);

  function nearest(event) {
    const rect = svgRef.current.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * W;
    const i = Math.floor((px - PAD.left) / slot);
    setActive(Math.min(bars.length - 1, Math.max(0, i)));
  }

  function handleKey(event) {
    if (event.key === "ArrowRight") setActive((a) => Math.min(bars.length - 1, (a ?? -1) + 1));
    else if (event.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? bars.length) - 1));
    else return;
    event.preventDefault();
  }

  const bar = active != null ? bars[active] : null;
  const tipLeft = bar ? Math.min(82, Math.max(18, ((PAD.left + slot * (active + 0.5)) / W) * 100)) : 0;
  const dateLabel = (t) => formatDate(t, { weekday: weekly ? undefined : "short", day: "numeric", month: "short" });

  return (
    <div className="chart">
      {bar && (
        <div className="chart-tooltip" style={{ left: `${tipLeft}%` }}>
          <strong>{bar.value != null ? `${Math.round(bar.value).toLocaleString()} kcal` : "Not logged"}</strong>
          <span>{weekly ? `Week of ${dateLabel(bar.date)} · daily avg` : dateLabel(bar.date)}</span>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        role="img"
        aria-label={`Calories per ${weekly ? "week (daily average)" : "day"}${goal ? `, goal ${goal} kcal` : ""}`}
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
            <text x={PAD.left - 6} y={y(t)} fill="#9c9c9c" fontSize="10" textAnchor="end" dominantBaseline="middle">
              {shortNumber(t)}
            </text>
          </g>
        ))}
        <text x={PAD.left} y={H - 6} fill="#9c9c9c" fontSize="10">{dateLabel(bars[0].date)}</text>
        <text x={W - PAD.right} y={H - 6} fill="#9c9c9c" fontSize="10" textAnchor="end">
          {dateLabel(bars[bars.length - 1].date)}
        </text>

        {bars.map((b, i) => {
          if (!b.value) return null;
          const bx = PAD.left + i * slot + gap / 2;
          const by = y(b.value);
          const r = Math.min(4, barW / 2, base - by);
          // Rounded top, square bottom anchored to the baseline.
          const d = `M${bx},${base} V${by + r} Q${bx},${by} ${bx + r},${by} H${bx + barW - r} Q${bx + barW},${by} ${bx + barW},${by + r} V${base} Z`;
          return <path key={b.key} d={d} fill={COLOR} opacity={active == null || active === i ? 1 : 0.55} />;
        })}

        {goal > 0 && (
          <g>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} stroke="#efefef" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x={W - PAD.right} y={y(goal) - 5} fill="#efefef" fontSize="10" fontWeight="600" textAnchor="end"
              stroke="#111" strokeWidth="3" paintOrder="stroke" strokeLinejoin="round">
              Goal {goal.toLocaleString()}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
