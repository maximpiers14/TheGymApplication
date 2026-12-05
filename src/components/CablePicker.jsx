import { useEffect, useState } from "react";
import { formatWeight, parseWeight, sortPlates } from "../utils/barbell";
import { PULLEY_OPTIONS, cableWeight, isConverted, stackTotal } from "../utils/cable";

/**
 * Pick a cable weight: type the number shown on the stack, choose the pulleys and
 * any extra plates. Shows the weight converted to 2 pulleys, and a simple drawing.
 * value: { stack: number | null, addOns: number[], pulleys }, onChange(newValue)
 */
export default function CablePicker({ value, onChange, settings, withPulleys = true }) {
  const { unit, cableAddOns } = settings;
  const { stack, addOns, pulleys } = value;
  const [text, setText] = useState(stack != null ? formatWeight(stack) : "");
  const [extra, setExtra] = useState(addOns.length > 0);
  const [otherText, setOtherText] = useState("");
  const [otherError, setOtherError] = useState("");

  // Keep the box in step if the value changes from outside.
  useEffect(() => {
    setText((current) => (parseWeight(current) === stack ? current : stack != null ? formatWeight(stack) : ""));
  }, [stack]);

  const update = (changes) => onChange({ ...value, ...changes });
  const convert = isConverted(value);
  const hasStack = stack != null && stack > 0;

  const addPlate = (w) => update({ addOns: sortPlates([...addOns, w]) });

  // A bigger (or unusual) plate that is not in the list.
  function addOther(event) {
    event.preventDefault();
    const w = parseWeight(otherText);
    if (w === null || w <= 0 || w > 100) {
      setOtherError("Enter a plate weight, e.g. 5");
      return;
    }
    addPlate(w);
    setOtherText("");
    setOtherError("");
  }

  function toggleExtra(on) {
    setExtra(on);
    if (!on) update({ addOns: [] });
  }

  return (
    <div className="picker">
      {/* ---------- 1. Number on the stack ---------- */}
      <span className="label center-label">Number on the stack</span>
      <div className="total">
        <input
          className="total-input"
          inputMode="decimal"
          placeholder="0"
          aria-label={`Number on the stack in ${unit}`}
          style={{ width: `${Math.max(2, text.length) + 0.6}ch` }}
          value={text}
          autoFocus={!hasStack}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setText(e.target.value);
            const typed = parseWeight(e.target.value);
            update({ stack: typed !== null && typed > 0 && typed <= 2000 ? typed : null });
          }}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        <span className="total-unit">{unit}</span>
      </div>

      {withPulleys && (
      <>
      {/* ---------- 2. Pulleys ---------- */}
      <h2 className="section-title">Pulleys</h2>
      <div className="segmented">
        {PULLEY_OPTIONS.map((p) => (
          <button key={p} type="button" className={p === pulleys ? "active" : ""} onClick={() => update({ pulleys: p })}>
            {p} {p === 1 ? "pulley" : "pulleys"}
          </button>
        ))}
      </div>

      {/* ---------- 3. Convert or not ---------- */}
      <h2 className="section-title">Recalculate to 2 pulleys?</h2>
      <div className="segmented">
        <button type="button" className={convert ? "active" : ""} onClick={() => update({ convert: true })}>Yes</button>
        <button type="button" className={!convert ? "active" : ""} onClick={() => update({ convert: false })}>
          No, actual weight
        </button>
      </div>
      <p className="muted small hint-text">
        {convert
          ? "Use this to compare cables with different pulleys: (stack + extra) × pulleys ÷ 2."
          : "The weight on the stack is saved as it is, without recalculating."}
      </p>

      </>
      )}

      {/* ---------- 4. Extra weight ---------- */}
      <h2 className="section-title">Extra plates on the stack?</h2>
      <div className="segmented">
        <button type="button" className={!extra ? "active" : ""} onClick={() => toggleExtra(false)}>No</button>
        <button type="button" className={extra ? "active" : ""} onClick={() => toggleExtra(true)}>Yes</button>
      </div>
      {extra && (
        <div className="addon-buttons">
          {sortPlates(cableAddOns).map((w) => (
            <button key={w} type="button" className="addon-button" onClick={() => addPlate(w)}>
              +{formatWeight(w)}
            </button>
          ))}
        </div>
      )}
      {extra && (
        <form className="row target-row" onSubmit={addOther}>
          <input className="input" inputMode="decimal" placeholder={`Other plate, e.g. 5 ${unit}`} value={otherText}
            onChange={(e) => { setOtherText(e.target.value); setOtherError(""); }} />
          <button type="submit" className="btn">Add</button>
        </form>
      )}
      {otherError && <p className="error small">{otherError}</p>}
      {extra && addOns.length > 0 && (
        <div className="chips addon-chips">
          {addOns.map((w, i) => (
            <span key={`${w}-${i}`} className="chip chip-removable">
              {formatWeight(w)} {unit}
              <button type="button" aria-label={`Remove ${formatWeight(w)} ${unit}`}
                onClick={() => update({ addOns: addOns.filter((_, j) => j !== i) })}>×</button>
            </span>
          ))}
        </div>
      )}

      {/* ---------- Result + drawing ---------- */}
      <div className="cable-result">
        <StackDrawing stack={hasStack ? stack : 0} addOns={addOns} />
        <div className="cable-result-text">
          <span className="label">{!withPulleys ? "Total weight" : convert ? "2-pulley weight" : "Actual weight"}</span>
          <span className="cable-total">
            {hasStack ? formatWeight(cableWeight(value)) : "–"} <small>{unit}</small>
          </span>
          {hasStack && (
            <span className="muted small">
              {addOns.length > 0 ? `${formatWeight(stack)} + ${addOns.map(formatWeight).join(" + ")} = ${formatWeight(stackTotal(value))}` : formatWeight(stack)}
              {withPulleys && convert && <> × {pulleys} ÷ 2</>}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * A simple weight stack without numbers. The pin sits roughly at the right height
 * (heavier = lower) and the extra plates hang on the part of the pin that sticks out.
 */
function StackDrawing({ stack, addOns }) {
  const PLATES = 14;
  const W = 170;
  const stackLeft = 8;
  const stackRight = 96;
  const plateH = 11;
  const gap = 3;
  const top = 26;
  const pinIndex = stack > 0 ? Math.min(PLATES - 1, Math.max(0, Math.round(Math.sqrt(stack / 120) * (PLATES - 1)))) : -1;
  const height = top + PLATES * (plateH + gap) + 8;
  const pinY = top + pinIndex * (plateH + gap) + plateH / 2;

  // Extra plates: bigger plate = taller disc. The heaviest hangs closest to the stack.
  const biggest = Math.max(2.5, ...addOns);
  const hanging = [...addOns].sort((a, b) => b - a).slice(0, 6);
  let x = stackRight + 6;
  const discs = hanging.map((w, i) => {
    const h = 16 + 30 * Math.sqrt(w / biggest);
    const width = 5 + 3 * Math.sqrt(w / biggest);
    const disc = { key: i, x, h, width };
    x += width + 1.5;
    return disc;
  });
  const pinEnd = Math.max(stackRight + 26, x + 6);

  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="stack-svg" role="img"
      aria-label={stack > 0 ? `Weight stack with the pin in${addOns.length ? `, ${addOns.length} extra plate(s) hanging on the pin` : ""}` : "Weight stack"}>
      {/* guide rods */}
      <rect x={stackLeft + 8} y={0} width={4} height={height} fill="#3f3f46" />
      <rect x={stackRight - 12} y={0} width={4} height={height} fill="#3f3f46" />
      {/* cable + top bracket */}
      <rect x={(stackLeft + stackRight) / 2 - 1.5} y={0} width={3} height={top - 6} fill="#9ca3af" />
      <rect x={(stackLeft + stackRight) / 2 - 14} y={top - 8} width={28} height={6} rx={2} fill="#6b7280" />

      {Array.from({ length: PLATES }, (_, i) => {
        const y = top + i * (plateH + gap);
        const lifted = i <= pinIndex;
        return (
          <rect key={i} x={stackLeft} y={y} width={stackRight - stackLeft} height={plateH} rx={2}
            fill={lifted ? "#52525b" : "#27272a"} stroke={lifted ? "#71717a" : "#3f3f46"} />
        );
      })}

      {pinIndex >= 0 && (
        <g>
          {/* the pin sticks out of the stack */}
          <rect x={stackRight - 16} y={pinY - 2} width={pinEnd - stackRight + 16} height={4} rx={2} fill="#4ade80" />
          <circle cx={pinEnd} cy={pinY} r={4.5} fill="#4ade80" />
          {/* extra plates hanging on the pin */}
          {discs.map((d) => (
            <rect key={d.key} x={d.x} y={pinY - d.h / 2} width={d.width} height={d.h} rx={2}
              fill="#eab308" stroke="#111" strokeWidth="1" />
          ))}
        </g>
      )}
    </svg>
  );
}
