import { useEffect, useState } from "react";
import { defaultSettings, saveSettings, useSettings } from "../db/settings";
import WeightListEditor from "../components/WeightListEditor";
import { formatWeight, parseWeight, sortPlates } from "../utils/barbell";

export default function Settings() {
  const settings = useSettings();
  if (!settings) return null;

  function changeUnit(unit) {
    if (unit === settings.unit) return;
    const ok = window.confirm(
      `Switch to ${unit}? Your bars and plates will be reset to standard ${unit} values.`
    );
    if (ok) saveSettings(defaultSettings(unit));
  }

  function resetDefaults() {
    if (window.confirm("Reset your bars and plates to the standard values?")) {
      saveSettings(defaultSettings(settings.unit));
    }
  }

  return (
    <section>
      <h1>Settings</h1>

      <h2 className="section-title">Unit</h2>
      <div className="segmented">
        {["kg", "lb"].map((u) => (
          <button key={u} type="button" className={settings.unit === u ? "active" : ""} onClick={() => changeUnit(u)}>
            {u}
          </button>
        ))}
      </div>

      <h2 className="section-title">Default starting weight</h2>
      <p className="muted small">Every new barbell starts with this bar.</p>
      <div className="chips" style={{ marginTop: 8 }}>
        {sortPlates(settings.bars).map((bar) => (
          <button key={bar} type="button"
            className={`chip ${bar === settings.defaultBar ? "chip-active" : ""}`}
            onClick={() => saveSettings({ defaultBar: bar })}>
            {formatWeight(bar)} {settings.unit}
          </button>
        ))}
      </div>

      <h2 className="section-title">Your bars & machines</h2>
      <WeightListEditor values={settings.bars} unit={settings.unit} placeholder="Add a starting weight"
        onChange={(bars) => saveSettings({ bars })} />

      <h2 className="section-title">Your plates</h2>
      <WeightListEditor values={settings.plates} unit={settings.unit} placeholder="Add a plate weight"
        onChange={(plates) => saveSettings({ plates })} />

      <div className="actions">
        <button type="button" className="btn" onClick={resetDefaults}>Reset bars & plates</button>
      </div>

      <h2 className="section-title">Dumbbells</h2>
      <div className="settings-grid">
        <NumberSetting label="Steps of" unit={settings.unit} value={settings.dumbbellStep} min={0.25}
          onSave={(dumbbellStep) => saveSettings({ dumbbellStep })} />
        <NumberSetting label="Heaviest" unit={settings.unit} value={settings.dumbbellMax} min={1}
          onSave={(dumbbellMax) => saveSettings({ dumbbellMax })} />
      </div>

      <h2 className="section-title">Cable extra plates</h2>
      <p className="muted small">
        Small plates you can put on top of a cable stack. Cable weights are converted to a
        2-pulley cable: (stack + extra plates) × pulleys ÷ 2.
      </p>
      <span className="label settings-label">Your extra plates</span>
      <WeightListEditor values={settings.cableAddOns} unit={settings.unit} placeholder="Add an add-on plate"
        onChange={(cableAddOns) => saveSettings({ cableAddOns })} />

      <h2 className="section-title">Daily calorie goal</h2>
      <CalorieGoal goal={settings.calorieGoal} />
    </section>
  );
}

function CalorieGoal({ goal }) {
  const [text, setText] = useState(goal ? String(goal) : "");
  const [saved, setSaved] = useState(false);
  useEffect(() => setText(goal ? String(goal) : ""), [goal]);

  async function save(event) {
    event.preventDefault();
    const value = Number(text) || null;
    await saveSettings({ calorieGoal: value });
    setSaved(true);
  }

  return (
    <form className="row target-row" onSubmit={save}>
      <div className="input-unit" style={{ flex: 1 }}>
        <input className="input" inputMode="numeric" placeholder="e.g. 2500 (empty = no goal)" value={text}
          onChange={(e) => { setText(e.target.value.replace(/\D/g, "").slice(0, 5)); setSaved(false); }} />
        <span>kcal</span>
      </div>
      <button type="submit" className="btn">{saved ? "Saved ✓" : "Save"}</button>
    </form>
  );
}

// A number that saves when you leave the box (or press enter).
function NumberSetting({ label, unit, value, min = 0, max = 1000, whole = false, onSave }) {
  const [text, setText] = useState(formatWeight(value));
  const [error, setError] = useState(false);
  useEffect(() => setText(formatWeight(value)), [value]);

  function commit() {
    let n = parseWeight(text);
    if (n !== null && whole) n = Math.round(n);
    if (n === null || n < min || n > max) {
      setError(true);
      setText(formatWeight(value));
      return;
    }
    setError(false);
    if (n !== value) onSave(n);
  }

  return (
    <label className="field">
      <span className="label">{label}</span>
      <div className="input-unit">
        <input className={`input ${error ? "input-error" : ""}`} inputMode="decimal" value={text}
          onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
        {unit && <span>{unit}</span>}
      </div>
    </label>
  );
}
