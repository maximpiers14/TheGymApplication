import { useEffect, useState } from "react";
import { defaultSettings, saveSettings, useSettings } from "../db/settings";
import WeightListEditor from "../components/WeightListEditor";
import DataBackup from "../components/DataBackup";
import { REP_LIMIT } from "../utils/repRange";
import { confirmDialog } from "../ui/dialog";
import { formatWeight, parseWeight, sortPlates } from "../utils/barbell";

export default function Settings() {
  const settings = useSettings();
  if (!settings) return null;

  async function changeUnit(unit) {
    if (unit === settings.unit) return;
    const ok = await confirmDialog({
      title: `Switch to ${unit}?`,
      message: `Your bars and plates will be reset to standard ${unit} values.`,
      confirmLabel: `Switch to ${unit}`,
    });
    if (ok) saveSettings(defaultSettings(unit));
  }

  async function resetDefaults() {
    const ok = await confirmDialog({
      title: "Reset bars & plates?", message: "Your bars and plates go back to the standard values.",
      confirmLabel: "Reset", danger: true,
    });
    if (ok) saveSettings(defaultSettings(settings.unit));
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

      <h2 className="section-title">Rep range</h2>
      <p className="muted small">
        For progressive overload. Before each exercise you see what you did last time and what to do
        today: you reached the top of the range → go up in weight, under the range → go down.
        You can give an exercise its own range when you edit it.
      </p>
      <div className="segmented" style={{ marginTop: 8 }}>
        <button type="button" className={settings.repRangeOn ? "active" : ""}
          onClick={() => saveSettings({ repRangeOn: true })}>On</button>
        <button type="button" className={!settings.repRangeOn ? "active" : ""}
          onClick={() => saveSettings({ repRangeOn: false })}>Off</button>
      </div>
      {settings.repRangeOn && (
        <div className="settings-grid" style={{ marginTop: 10 }}>
          <NumberSetting label="From" unit="reps" value={settings.repMin} min={1} max={REP_LIMIT} whole
            onSave={(repMin) => saveSettings({ repMin, repMax: Math.max(repMin, settings.repMax), repRangeCustom: true })} />
          <NumberSetting label="To" unit="reps" value={settings.repMax} min={1} max={REP_LIMIT} whole
            onSave={(repMax) => saveSettings({ repMax, repMin: Math.min(repMax, settings.repMin), repRangeCustom: true })} />
        </div>
      )}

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

      <h2 className="section-title">Cable stations</h2>
      <p className="muted small">
        A cable with 2 pulleys feels heavier than one with 4 pulleys. Each cable exercise has a
        base station (choose it when you edit the exercise). On the other station the app
        estimates what weight to pick, and those sets don’t count as your best.
      </p>
      <div className="settings-grid" style={{ marginTop: 10 }}>
        <NumberSetting label="2 pulleys feels heavier by" unit="%" value={settings.pulleyDifference} min={0} max={100}
          onSave={(pulleyDifference) => saveSettings({ pulleyDifference })} />
      </div>
      <p className="muted small hint-text">
        Used until you have done an exercise on both stations; after that the app uses your own sets.
      </p>

      <h2 className="section-title">Cable extra plates</h2>
      <p className="muted small">Small plates you can put on top of a cable stack.</p>
      <span className="label settings-label">Your extra plates</span>
      <WeightListEditor values={settings.cableAddOns} unit={settings.unit} placeholder="Add an add-on plate"
        onChange={(cableAddOns) => saveSettings({ cableAddOns })} />

      <h2 className="section-title">Daily calorie goal</h2>
      <CalorieGoal goal={settings.calorieGoal} />

      <h2 className="section-title">Import / export data</h2>
      <DataBackup />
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
