import { useState } from "react";
import Sheet from "../Sheet";
import BarbellBuilder from "../BarbellBuilder";
import DumbbellPicker from "../DumbbellPicker";
import CablePicker from "../CablePicker";
import { formatWeight, parseWeight, totalWeight } from "../../utils/barbell";
import { cableWeight } from "../../utils/cable";

const MODE_LABELS = {
  plates: "Load plates",
  dumbbell: "Dumbbell",
  cable: "Weight stack",
  stack: "Weight stack",
  number: "Type weight",
};

// Which pickers each kind of exercise gets (the first one opens by default).
const MODES_FOR_TYPE = {
  barbell: ["plates", "number"],
  dumbbell: ["dumbbell", "number"],
  cable: ["cable", "number"],
  machine: ["stack", "number"], // weight stack machine
  stack: ["stack", "number"], // (old name, before it was merged into "machine")
  plate2: ["plates", "number"],
  plate1: ["plates", "number"],
  bodyweight: ["number"],
  other: ["number", "plates"],
};

// Plate-loaded machines use a starting weight (default 0) instead of a bar;
// a 1-side machine (T-bar) counts the plates once.
const isMachineType = (type) => type === "plate2" || type === "plate1";
const sidesFor = (type) => (type === "plate1" ? 1 : 2);

function initialMode(set, modes) {
  if (set.cable && modes.includes("cable")) return "cable";
  if (set.cable && modes.includes("stack")) return "stack";
  if (set.plates && modes.includes("plates")) return "plates";
  if (set.weight != null && modes.includes("number") && modes[0] !== "dumbbell") return "number";
  return modes[0];
}

// Choose the weight for one set.
export default function WeightSheet({ set, exerciseType, settings, onSave, onClose }) {
  const { unit } = settings;
  const modes = MODES_FOR_TYPE[exerciseType] ?? MODES_FOR_TYPE.other;
  const [mode, setMode] = useState(() => initialMode(set, modes));

  const sides = sidesFor(exerciseType);
  const [barbell, setBarbell] = useState({
    barWeight: set.barWeight ?? (isMachineType(exerciseType) ? 0 : settings.defaultBar),
    plates: set.plates ?? [],
  });
  const [dumbbell, setDumbbell] = useState(() => set.weight ?? settings.dumbbellStep * 10);
  const [cable, setCable] = useState(() =>
    set.cable
      ? { ...set.cable, addOns: [...(set.cable.addOns ?? [])] }
      : exerciseType === "machine" || exerciseType === "stack"
        ? { stack: null, addOns: [], pulleys: null, convert: false }
        : { stack: null, addOns: [], pulleys: 2 }
  );
  const [number, setNumber] = useState(set.weight != null ? String(set.weight) : "");
  const [error, setError] = useState("");

  const step = unit === "kg" ? 2.5 : 5;
  function bump(delta) {
    const current = parseWeight(number) ?? 0;
    setNumber(formatWeight(Math.max(0, current + delta)));
  }

  function save() {
    const none = { barWeight: null, plates: null, cable: null };
    if (mode === "plates") {
      onSave({
        ...none,
        weight: totalWeight(barbell.barWeight, barbell.plates, sides),
        barWeight: barbell.barWeight,
        plates: barbell.plates,
        sides,
      });
      return;
    }
    if (mode === "dumbbell") {
      onSave({ ...none, weight: dumbbell });
      return;
    }
    if (mode === "cable" || mode === "stack") {
      if (!cable.stack) {
        setError("Type the number you see on the stack.");
        return;
      }
      // A weight stack machine has no pulleys: the weight is stack + extra plates.
      const saved = mode === "stack" ? { ...cable, pulleys: null, convert: false } : cable;
      onSave({ ...none, weight: cableWeight(saved), cable: saved });
      return;
    }
    if (number.trim() === "") {
      onSave({ ...none, weight: null }); // e.g. bodyweight
      return;
    }
    const weight = parseWeight(number);
    if (weight === null) {
      setError("Enter a valid weight.");
      return;
    }
    onSave({ ...none, weight });
  }

  return (
    <Sheet
      title="Set weight"
      onClose={onClose}
      footer={<button type="button" className="btn btn-primary btn-block" onClick={save}>Done</button>}
    >
      {modes.length > 1 && (
        <div className="segmented">
          {modes.map((m) => (
            <button key={m} type="button" className={mode === m ? "active" : ""} onClick={() => setMode(m)}>
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>
      )}

      {mode === "plates" && (
        <BarbellBuilder value={barbell} onChange={setBarbell} settings={settings}
          kind={isMachineType(exerciseType) ? "machine" : "barbell"} sides={sides} />
      )}
      {mode === "dumbbell" && <DumbbellPicker value={dumbbell} onChange={setDumbbell} settings={settings} />}
      {(mode === "cable" || mode === "stack") && (
        <CablePicker value={cable} onChange={(c) => { setCable(c); setError(""); }} settings={settings}
          withPulleys={mode === "cable"} />
      )}
      {mode === "number" && (
        <>
          <div className="number-entry">
            <button type="button" className="btn step-btn" onClick={() => bump(-step)}>−{step}</button>
            <div className="number-field">
              <input className="input big-input" inputMode="decimal" placeholder="0" autoFocus value={number}
                onChange={(e) => { setNumber(e.target.value); setError(""); }} />
              <span className="muted">{unit}</span>
            </div>
            <button type="button" className="btn step-btn" onClick={() => bump(step)}>+{step}</button>
          </div>
          <p className="muted small center">Leave empty for bodyweight.</p>
        </>
      )}
      {error && <p className="error">{error}</p>}
    </Sheet>
  );
}
