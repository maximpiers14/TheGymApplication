import { useState } from "react";
import Sheet from "../Sheet";
import BarbellBuilder from "../BarbellBuilder";
import { formatWeight, parseWeight, totalWeight } from "../../utils/barbell";

// Choose the weight for one set: load plates on a bar/machine, or just type a number.
export default function WeightSheet({ set, exerciseType, settings, onSave, onClose }) {
  const { unit } = settings;
  const startInPlates = set.plates != null || (set.weight == null && exerciseType === "barbell");
  const [mode, setMode] = useState(startInPlates ? "plates" : "number");
  const [barbell, setBarbell] = useState({
    barWeight: set.barWeight ?? settings.defaultBar,
    plates: set.plates ?? [],
  });
  const [number, setNumber] = useState(set.weight != null ? String(set.weight) : "");
  const [error, setError] = useState("");

  const step = unit === "kg" ? 2.5 : 5;
  function bump(delta) {
    const current = parseWeight(number) ?? 0;
    setNumber(formatWeight(Math.max(0, current + delta)));
  }

  function save() {
    if (mode === "plates") {
      onSave({
        weight: totalWeight(barbell.barWeight, barbell.plates),
        barWeight: barbell.barWeight,
        plates: barbell.plates,
      });
      return;
    }
    if (number.trim() === "") {
      onSave({ weight: null, barWeight: null, plates: null }); // e.g. bodyweight
      return;
    }
    const weight = parseWeight(number);
    if (weight === null) {
      setError("Enter a valid weight.");
      return;
    }
    onSave({ weight, barWeight: null, plates: null });
  }

  return (
    <Sheet
      title="Set weight"
      onClose={onClose}
      footer={<button type="button" className="btn btn-primary btn-block" onClick={save}>Done</button>}
    >
      <div className="segmented">
        <button type="button" className={mode === "plates" ? "active" : ""} onClick={() => setMode("plates")}>
          Load plates
        </button>
        <button type="button" className={mode === "number" ? "active" : ""} onClick={() => setMode("number")}>
          Type weight
        </button>
      </div>

      {mode === "plates" ? (
        <BarbellBuilder value={barbell} onChange={setBarbell} settings={settings} />
      ) : (
        <div className="number-entry">
          <button type="button" className="btn step-btn" onClick={() => bump(-step)}>−{step}</button>
          <div className="number-field">
            <input className="input big-input" inputMode="decimal" placeholder="0" autoFocus value={number}
              onChange={(e) => { setNumber(e.target.value); setError(""); }} />
            <span className="muted">{unit}</span>
          </div>
          <button type="button" className="btn step-btn" onClick={() => bump(step)}>+{step}</button>
        </div>
      )}
      {mode === "number" && <p className="muted small center">Leave empty for bodyweight.</p>}
      {error && <p className="error">{error}</p>}
    </Sheet>
  );
}
