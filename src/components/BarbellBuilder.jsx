import { useState } from "react";
import BarbellDrawing from "./BarbellDrawing";
import {
  formatWeight, parseWeight, plateColor, platesForTarget, sortPlates, textColorFor, totalWeight,
} from "../utils/barbell";

/**
 * Load a barbell by tapping plates.
 *
 * value:    { barWeight: number, plates: number[] }  (plates = ONE side)
 * onChange: called with the new value
 * settings: { unit, bars, plates } from useSettings()
 */
export default function BarbellBuilder({ value, onChange, settings }) {
  const { barWeight, plates } = value;
  const { unit } = settings;
  const [target, setTarget] = useState("");
  const [message, setMessage] = useState("");
  const [customBar, setCustomBar] = useState("");

  const total = totalWeight(barWeight, plates);
  // Show the current bar even if it was removed from Settings.
  const barOptions = sortPlates([...new Set([...settings.bars, barWeight])]);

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
      setMessage("Enter a valid bar or machine weight (0 or more).");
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
      setMessage(`The bar alone weighs ${formatWeight(barWeight)} ${unit}.`);
      return;
    }
    const result = platesForTarget(goal, barWeight, settings.plates);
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
          ? `Per side: ${plates.map(formatWeight).join(" + ")}`
          : "Empty bar: tap plates below to load it"}
      </p>

      <BarbellDrawing plates={plates} unit={unit} availablePlates={settings.plates} onRemove={removePlateAt} />
      {plates.length > 0 && <p className="hint muted">Tap a plate on the bar to remove it</p>}

      <h2 className="section-title">Bar / machine starting weight</h2>
      <div className="chips">
        {barOptions.map((bar) => (
          <button key={bar} type="button" className={`chip ${bar === barWeight ? "chip-active" : ""}`}
            onClick={() => update({ barWeight: bar })}>
            {formatWeight(bar)} {unit}
          </button>
        ))}
      </div>
      <form className="row target-row" onSubmit={applyCustomBar}>
        <input className="input" inputMode="decimal" placeholder="Other weight, e.g. 7 or 0"
          value={customBar} onChange={(e) => setCustomBar(e.target.value)} />
        <button type="submit" className="btn">Set</button>
      </form>

      <h2 className="section-title">Add plates (per side)</h2>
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
