import { useState } from "react";
import BarbellDrawing from "./BarbellDrawing";
import {
  formatWeight, parseWeight, plateColor, platesForTarget, sortPlates, textColorFor, totalWeight,
} from "../utils/barbell";

/**
 * Load a barbell or a plate-loaded machine by tapping plates.
 *
 * value:    { barWeight: number, plates: number[] }  (plates = ONE side)
 * onChange: called with the new value
 * settings: { unit, bars, plates } from useSettings()
 * kind:     "barbell" (bar weights from Settings) or "machine" (starting weight, default 0)
 * sides:    2 = plates on both sides (barbell, hack squat), 1 = one place (T-bar)
 */
export default function BarbellBuilder({ value, onChange, settings, kind = "barbell", sides = 2 }) {
  const isMachine = kind === "machine";
  const what = isMachine ? "machine" : "bar";
  const { barWeight, plates } = value;
  const { unit } = settings;
  const [target, setTarget] = useState("");
  const [message, setMessage] = useState("");
  const [customBar, setCustomBar] = useState("");

  const total = totalWeight(barWeight, plates, sides);
  // Barbell: your bars from Settings. Machine: 0 and the current starting weight.
  // (The current one is always shown, even if it was removed from Settings.)
  const barOptions = sortPlates([...new Set([...(isMachine ? [0] : settings.bars), barWeight])]);

  function update(changes) {
    setMessage("");
    onChange({ barWeight, plates, ...changes });
  }

  const addPlate = (weight) => update({ plates: sortPlates([...plates, weight]) });
  const removePlateAt = (index) => update({ plates: plates.filter((_, i) => i !== index) });
  const removeLast = () => update({ plates: plates.slice(0, -1) }); // outermost (lightest) plate
  const clear = () => update({ plates: [] });

  function applyCustomBar(event) {
    event.preventDefault();
    const weight = parseWeight(customBar);
    if (weight === null) {
      setMessage(`Enter a valid ${what} weight (0 or more).`);
      return;
    }
    update({ barWeight: weight });
    setCustomBar("");
  }

  function loadTarget(event) {
    event.preventDefault();
    const goal = parseWeight(target);
    if (goal === null) {
      setMessage("Enter a valid weight.");
      return;
    }
    if (goal < barWeight) {
      setMessage(`The ${what} alone weighs ${formatWeight(barWeight)} ${unit}.`);
      return;
    }
    const result = platesForTarget(goal, barWeight, settings.plates, sides);
    onChange({ barWeight, plates: result.plates });
    setMessage(
      result.exact
        ? ""
        : `Can’t make exactly ${formatWeight(goal)} ${unit} with your plates. Loaded ${formatWeight(result.achieved)} ${unit}.`
    );
  }

  return (
    <div className="barbell-builder">
      <div className="total">
        <span className="total-number">{formatWeight(total)}</span>
        <span className="total-unit">{unit}</span>
      </div>
      <p className="per-side muted">
        {plates.length
          ? `${sides === 2 ? "Per side" : "Plates"}: ${plates.map(formatWeight).join(" + ")}`
          : `No plates yet: tap plates below to load the ${what}`}
      </p>

      <BarbellDrawing plates={plates} unit={unit} availablePlates={settings.plates} onRemove={removePlateAt} sides={sides} />
      {plates.length > 0 && <p className="hint muted">Tap a plate to remove it</p>}

      <h2 className="section-title">{isMachine ? "Machine starting weight" : "Bar / machine starting weight"}</h2>
      {isMachine && <p className="muted small hint-text">What the machine weighs without plates. Use 0 if you don’t know.</p>}
      <div className="chips">
        {barOptions.map((bar) => (
          <button key={bar} type="button" className={`chip ${bar === barWeight ? "chip-active" : ""}`}
            onClick={() => update({ barWeight: bar })}>
            {formatWeight(bar)} {unit}
          </button>
        ))}
      </div>
      <form className="row target-row" onSubmit={applyCustomBar}>
        <input className="input" inputMode="decimal" placeholder={isMachine ? "Starting weight, e.g. 40" : "Other weight, e.g. 7 or 0"}
          value={customBar} onChange={(e) => setCustomBar(e.target.value)} />
        <button type="submit" className="btn">Set</button>
      </form>

      <h2 className="section-title">{sides === 2 ? "Add plates (per side)" : "Add plates"}</h2>
      <div className="plate-buttons">
        {sortPlates(settings.plates).map((weight) => {
          const color = plateColor(weight, unit, settings.plates);
          return (
            <button key={weight} type="button" className="plate-button" onClick={() => addPlate(weight)}
              style={{ background: color, color: textColorFor(color) }}>
              {formatWeight(weight)}
            </button>
          );
        })}
      </div>

      <div className="row">
        <button type="button" className="btn btn-small" onClick={removeLast} disabled={!plates.length}>
          Remove last
        </button>
        <button type="button" className="btn btn-small btn-danger" onClick={clear} disabled={!plates.length}>
          Clear
        </button>
      </div>

      <h2 className="section-title">Or load a target weight</h2>
      <form className="row target-row" onSubmit={loadTarget}>
        <input className="input" inputMode="decimal" placeholder={`e.g. 100`} value={target}
          onChange={(e) => setTarget(e.target.value)} />
        <button type="submit" className="btn btn-primary">Load</button>
      </form>
      {message && <p className="notice">{message}</p>}
    </div>
  );
}
