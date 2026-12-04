import { useState } from "react";
import { formatWeight, parseWeight, sortPlates } from "../utils/barbell";

// Edits a list of weights (your bars or your plates): tap × to remove, type to add.
export default function WeightListEditor({ values, unit, onChange, placeholder }) {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  function add(event) {
    event.preventDefault();
    const weight = parseWeight(input);
    if (weight === null || weight <= 0) {
      setError("Enter a weight above 0.");
      return;
    }
    if (values.includes(weight)) {
      setError(`${formatWeight(weight)} ${unit} is already in the list.`);
      return;
    }
    onChange(sortPlates([...values, weight]));
    setInput("");
    setError("");
  }

  function remove(weight) {
    if (values.length === 1) {
      setError("Keep at least one.");
      return;
    }
    onChange(values.filter((v) => v !== weight));
    setError("");
  }

  return (
    <div>
      <div className="chips">
        {sortPlates(values).map((w) => (
          <span key={w} className="chip chip-removable">
            {formatWeight(w)} {unit}
            <button type="button" aria-label={`Remove ${formatWeight(w)} ${unit}`} onClick={() => remove(w)}>×</button>
          </span>
        ))}
      </div>
      <form className="row target-row" onSubmit={add}>
        <input className="input" inputMode="decimal" placeholder={placeholder} value={input}
          onChange={(e) => setInput(e.target.value)} />
        <button type="submit" className="btn">Add</button>
      </form>
      {error && <p className="error small">{error}</p>}
    </div>
  );
}
