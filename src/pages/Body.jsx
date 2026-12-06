import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { deleteDay, getDay, saveDay, useAllDays, weightTrend } from "../db/daily";
import { useSettings } from "../db/settings";
import { parseWeight } from "../utils/barbell";
import { addDays, daysBetween, fromKey, todayKey } from "../utils/dates";
import { formatDate } from "../utils/format";
import StatTile from "../components/StatTile";
import WeightChart from "../components/charts/WeightChart";
import CaloriesChart from "../components/charts/CaloriesChart";
import { confirmDialog } from "../ui/dialog";
import { useRemembered } from "../ui/navigation";

const RANGES = [
  { key: "1W", label: "1W", days: 7 },
  { key: "1M", label: "1M", days: 30 },
  { key: "3M", label: "3M", days: 90 },
  { key: "1Y", label: "1Y", days: 365 },
  { key: "all", label: "All", days: null },
];
const RECENT = 14;

export default function Body() {
  const settings = useSettings();
  const days = useAllDays();
  const [rangeKey, setRangeKey] = useRemembered("body-range", "1M");
  const formRef = useRef(null);

  // ---------- Log form ----------
  const [date, setDate] = useState(todayKey());
  const [weightText, setWeightText] = useState("");
  const [caloriesText, setCaloriesText] = useState("");
  const [status, setStatus] = useState("");

  // Load what's already saved for the chosen day.
  useEffect(() => {
    let cancelled = false;
    getDay(date).then((day) => {
      if (cancelled) return;
      setWeightText(day?.weight != null ? String(day.weight) : "");
      setCaloriesText(day?.calories != null ? String(day.calories) : "");
      setStatus("");
    });
    return () => { cancelled = true; };
  }, [date]);

  if (!settings || !days) return null;
  const unit = settings.unit;

  async function handleSave(event) {
    event.preventDefault();
    const weight = weightText.trim() === "" ? null : parseWeight(weightText);
    const calories = caloriesText.trim() === "" ? null : Number(caloriesText.replace(/\D/g, ""));
    if (weight === null && weightText.trim() !== "") return setStatus("error:Enter a valid weight.");
    if (weight !== null && (weight <= 0 || weight > 700)) return setStatus("error:That weight doesn’t look right.");
    if (calories !== null && calories > 20000) return setStatus("error:That’s a lot of calories, check the number.");
    await saveDay({ date, weight, calories, unit });
    setStatus(weight == null && calories == null ? "ok:Entry removed" : "ok:Saved ✓");
  }

  function editDay(key) {
    setDate(key);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function removeDay(key) {
    const ok = await confirmDialog({
      title: `Delete ${formatDate(fromKey(key), { day: "numeric", month: "long" })}?`,
      message: "The body weight and calories of this day are removed.",
      confirmLabel: "Delete", danger: true,
    });
    if (!ok) return;
    await deleteDay(key);
    if (key === date) { setWeightText(""); setCaloriesText(""); }
  }

  // ---------- Range + chart data ----------
  const today = todayKey();
  const range = RANGES.find((r) => r.key === rangeKey);
  const startKey = range.days ? addDays(today, -(range.days - 1)) : (days[0]?.date ?? today);
  const inRange = days.filter((d) => d.date >= startKey && d.date <= today);

  // Weight: averages use all data, so the first days of a range are averaged correctly too.
  const weightPoints = weightTrend(days.filter((d) => d.unit === unit)).filter((p) => p.key >= startKey && p.key <= today);
  const otherUnit = inRange.some((d) => d.weight != null && d.unit !== unit);

  // Calories: one bar per day, or per week (daily average) for long ranges.
  const caloriesByDay = new Map(inRange.filter((d) => d.calories != null).map((d) => [d.date, d.calories]));
  const totalDays = daysBetween(startKey, today) + 1;
  const weekly = totalDays > 92;
  const bars = [];
  for (let i = 0; i < totalDays; i += weekly ? 7 : 1) {
    const key = addDays(startKey, i);
    const values = [];
    for (let j = 0; j < (weekly ? 7 : 1) && i + j < totalDays; j++) {
      const v = caloriesByDay.get(addDays(startKey, i + j));
      if (v != null) values.push(v);
    }
    bars.push({ key, date: fromKey(key), value: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null });
  }

  const calorieDays = [...caloriesByDay.values()];
  const avgCalories = calorieDays.length ? Math.round(calorieDays.reduce((a, b) => a + b, 0) / calorieDays.length) : null;
  const firstW = weightPoints[0];
  const lastW = weightPoints[weightPoints.length - 1];
  const change = weightPoints.length > 1 ? Math.round((lastW.average - firstW.average) * 10) / 10 : null;

  const recent = [...days].reverse().slice(0, RECENT);
  const [statusType, statusText] = status.split(":");

  return (
    <section>
      <h1>Body</h1>

      {/* ---------- Log ---------- */}
      <form ref={formRef} className="log-card" onSubmit={handleSave}>
        <div className="log-date">
          <button type="button" className="icon-btn icon-btn-small" aria-label="Previous day"
            onClick={() => setDate(addDays(date, -1))}>‹</button>
          <label className="date-picker">
            <span>{date === today ? "Today" : formatDate(fromKey(date), { weekday: "long", day: "numeric", month: "long" })}</span>
            <input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
          <button type="button" className="icon-btn icon-btn-small" aria-label="Next day"
            onClick={() => setDate(addDays(date, 1))} disabled={date >= today}>›</button>
        </div>

        <div className="log-fields">
          <label className="field">
            <span className="label">Body weight</span>
            <div className="input-unit">
              <input className="input" inputMode="decimal" placeholder="0.0" value={weightText}
                onChange={(e) => { setWeightText(e.target.value); setStatus(""); }} />
              <span>{unit}</span>
            </div>
          </label>
          <label className="field">
            <span className="label">Calories</span>
            <div className="input-unit">
              <input className="input" inputMode="numeric" placeholder="0" value={caloriesText}
                onChange={(e) => { setCaloriesText(e.target.value.replace(/\D/g, "").slice(0, 5)); setStatus(""); }} />
              <span>kcal</span>
            </div>
          </label>
        </div>

        <button type="submit" className="btn btn-primary btn-block">Save</button>
        {status && <p className={statusType === "error" ? "error small" : "saved small"}>{statusText}</p>}
      </form>

      {days.length === 0 ? (
        <p className="muted empty-workout">Log your weight and calories to see your graphs here.</p>
      ) : (
        <>
          {/* ---------- Range filter: scopes everything below ---------- */}
          <div className="segmented range-filter" role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <button key={r.key} type="button" className={r.key === rangeKey ? "active" : ""}
                onClick={() => setRangeKey(r.key)}>
                {r.label}
              </button>
            ))}
          </div>

          <div className="stats stats-3 stats-card">
            <StatTile label="Latest weight" value={lastW ? lastW.value : "–"} detail={lastW ? unit : "no data"} />
            <StatTile label="Change" value={change == null ? "–" : `${change > 0 ? "+" : change < 0 ? "−" : ""}${Math.abs(change)}`}
              detail={change == null ? "need 2 weigh-ins" : `${unit}, 7-day avg`} />
            <StatTile label="Avg calories" value={avgCalories ? avgCalories.toLocaleString() : "–"}
              detail={`${calorieDays.length} day${calorieDays.length === 1 ? "" : "s"} logged`} />
          </div>

          <h2 className="section-title">Body weight ({unit})</h2>
          {weightPoints.length ? (
            <WeightChart points={weightPoints} start={fromKey(startKey)} end={fromKey(today)} unit={unit} />
          ) : (
            <p className="muted small chart-empty">No weigh-ins in this period.</p>
          )}
          {otherUnit && <p className="muted small">Weigh-ins saved in another unit are not shown.</p>}

          <h2 className="section-title">
            Calories {weekly && <span className="title-note">(daily average per week)</span>}
          </h2>
          {calorieDays.length ? (
            <CaloriesChart bars={bars} goal={settings.calorieGoal} weekly={weekly} />
          ) : (
            <p className="muted small chart-empty">No calories logged in this period.</p>
          )}
          {!settings.calorieGoal && (
            <p className="muted small">
              Tip: set a daily calorie goal in <Link to="/settings" className="inline-link">Settings</Link> to see it on the graph.
            </p>
          )}

          {/* ---------- Recent entries (also the table view of the graphs) ---------- */}
          <h2 className="section-title">Recent entries</h2>
          <table className="sets-table day-table">
            <thead>
              <tr><th>Date</th><th>Weight</th><th>Calories</th><th /></tr>
            </thead>
            <tbody>
              {recent.map((d) => (
                <tr key={d.date} className={d.date === date ? "row-selected" : ""}>
                  <td>
                    <button type="button" className="link-btn" onClick={() => editDay(d.date)}>
                      {formatDate(fromKey(d.date), { weekday: "short", day: "numeric", month: "short" })}
                    </button>
                  </td>
                  <td>{d.weight != null ? `${d.weight} ${d.unit}` : "–"}</td>
                  <td>{d.calories != null ? d.calories.toLocaleString() : "–"}</td>
                  <td>
                    <button type="button" className="icon-btn small-x" aria-label="Delete entry"
                      onClick={() => removeDay(d.date)}>×</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted small">Tap a date to edit that day.</p>
        </>
      )}
    </section>
  );
}
