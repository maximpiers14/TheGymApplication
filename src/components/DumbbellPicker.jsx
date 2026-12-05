import { useEffect, useRef, useState } from "react";
import { formatWeight, parseWeight } from "../utils/barbell";

/**
 * Pick a dumbbell weight. The drawing grows with the weight.
 * value: weight per dumbbell, onChange(newWeight)
 */
export default function DumbbellPicker({ value, onChange, settings }) {
  const { unit, dumbbellStep: step, dumbbellMax: max } = settings;
  const rowRef = useRef(null);
  const [text, setText] = useState(formatWeight(value));

  // When the weight changes with − / + or a tap on the row, show it in the box.
  useEffect(() => {
    setText((current) => (parseWeight(current) === value ? current : formatWeight(value)));
  }, [value]);

  // All weights from one step up to the heaviest: 1, 2, 3 … 50
  const weights = [];
  for (let w = step; w <= max + 1e-9; w += step) weights.push(Math.round(w * 1000) / 1000);
  if (!weights.includes(value)) weights.push(value); // a weight from before a settings change
  weights.sort((a, b) => a - b);

  // Keep the chosen weight in the middle of the scroll row.
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector(".chip-active");
    if (row && chip) row.scrollTo({ left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2, behavior: "smooth" });
  }, [value]);

  const index = weights.indexOf(value);
  const prev = weights[index - 1];
  const next = weights[index + 1];

  return (
    <div className="picker">
      <div className="total">
        <input
          className="total-input"
          inputMode="decimal"
          style={{ width: `${Math.max(2, text.length) + 0.6}ch` }}
          aria-label={`Weight per dumbbell in ${unit}`}
          value={text}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setText(e.target.value);
            const typed = parseWeight(e.target.value);
            if (typed !== null && typed > 0 && typed <= 1000) onChange(typed);
          }}
          onBlur={() => setText(formatWeight(value))}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        <span className="total-unit">{unit}</span>
      </div>
      <p className="per-side muted">per dumbbell · tap the number to type</p>

      <div className="dumbbell-row">
        <button type="button" className="btn step-btn" onClick={() => onChange(prev)} disabled={prev == null}
          aria-label={`Lighter: ${prev ?? ""} ${unit}`}>−</button>
        <DumbbellDrawing weight={value} max={Math.max(max, value)} />
        <button type="button" className="btn step-btn" onClick={() => onChange(next)} disabled={next == null}
          aria-label={`Heavier: ${next ?? ""} ${unit}`}>+</button>
      </div>

      <div className="weight-scroller" ref={rowRef}>
        {weights.map((w) => (
          <button key={w} type="button" className={`chip ${w === value ? "chip-active" : ""}`} onClick={() => onChange(w)}>
            {formatWeight(w)}
          </button>
        ))}
      </div>
    </div>
  );
}

function DumbbellDrawing({ weight, max }) {
  // 0 → smallest heads, max → biggest heads
  const ratio = Math.sqrt(Math.min(1, weight / max));
  const headH = 34 + 76 * ratio;
  const headW = 12 + 30 * ratio;
  const plates = 1 + Math.round(ratio * 2); // 1–3 discs per side
  const handle = 64;
  const cx = 110;
  const cy = 60;
  const discW = headW / plates;

  const side = (dir) =>
    Array.from({ length: plates }, (_, i) => {
      // inner discs are the biggest
      const h = headH * (1 - i * 0.14);
      const x = dir < 0 ? cx - handle / 2 - discW * (i + 1) : cx + handle / 2 + discW * i;
      return <rect key={`${dir}-${i}`} x={x} y={cy - h / 2} width={discW - 1.5} height={h} rx={4} fill="#4ade80" />;
    });

  return (
    <svg viewBox="0 0 220 120" className="dumbbell-svg" role="img" aria-label={`Dumbbell, ${formatWeight(weight)}`}>
      <rect x={cx - handle / 2 - 4} y={cy - 7} width={handle + 8} height={14} rx={5} fill="#9ca3af" />
      <rect x={cx - handle / 2 + 8} y={cy - 7} width={handle - 16} height={14} fill="url(#grip)" />
      <defs>
        <pattern id="grip" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 4 L4 0" stroke="#6b7280" strokeWidth="0.7" />
        </pattern>
      </defs>
      {side(-1)}
      {side(1)}
    </svg>
  );
}
