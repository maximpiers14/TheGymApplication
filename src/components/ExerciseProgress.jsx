import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { getExerciseHistory, sessionBests } from "../db/workouts";
import { useSettings } from "../db/settings";
import { formatDate, formatSet } from "../utils/format";
import { baseStationFor, onBaseStation, stationLabel, stationOf } from "../utils/cable";
import ProgressChart from "./ProgressChart";

const SHOWN = 8;

// Weight graph and past sessions for one exercise.
export default function ExerciseProgress({ exercise }) {
  const exerciseId = exercise.id;
  const settings = useSettings();
  const history = useLiveQuery(() => getExerciseHistory(exerciseId), [exerciseId]);
  const [showAll, setShowAll] = useState(false);

  if (!history || !settings) return null;

  if (history.length === 0) {
    return (
      <>
        <h2 className="section-title">Weight</h2>
        <p className="muted">Finish a workout with this exercise to see your progress here.</p>
      </>
    );
  }

  // The graph only uses sessions in your current unit, so kg and lb don't mix.
  // One point per session: the heaviest weight you lifted (bar/machine + plates).
  // Cables: sets on another station than the base get their own (hollow) points.
  const unit = settings.unit;
  const base = baseStationFor(exercise, history);
  const points = history
    .filter((s) => s.unit === unit)
    .flatMap((s) => {
      const main = s.sets.filter((set) => onBaseStation(set, base));
      const other = s.sets.filter((set) => !onBaseStation(set, base));
      return [
        { date: s.date, value: sessionBests(main).heaviest },
        ...(other.length ? [{ date: s.date, value: sessionBests(other).heaviest, other: true,
          note: stationLabel(stationOf(other[0])) }] : []),
      ];
    })
    .filter((p) => p.value > 0)
    .reverse(); // oldest first

  const visible = showAll ? history : history.slice(0, SHOWN);

  return (
    <>
      <h2 className="section-title">Weight ({unit})</h2>
      {points.length > 0 ? (
        <ProgressChart points={points} unit={unit} label="Heaviest weight per session"
          mainLabel={base ? stationLabel(base) + " (base)" : null}
          otherLabel={base ? stationLabel(base === 2 ? 4 : 2) : null} />
      ) : (
        <p className="muted small chart-empty">No weight logged for this exercise yet.</p>
      )}

      <h2 className="section-title">Sessions</h2>
      <ul className="session-list">
        {visible.map((s) => (
          <li key={`${s.workoutId}-${s.date}`}>
            <Link to={`/history/${s.workoutId}`} className="session-row">
              <span className="session-date">{formatDate(s.date, { day: "numeric", month: "short", year: "2-digit" })}</span>
              <span className="session-sets">
                {s.sets.map((set) => formatSet(set) +
                  (base && !onBaseStation(set, base) ? ` (${stationLabel(stationOf(set))})` : "")).join(" · ")}
                {s.unit !== unit && <span className="muted"> ({s.unit})</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {history.length > SHOWN && (
        <button type="button" className="btn btn-small add-set" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Show less" : `Show all ${history.length} sessions`}
        </button>
      )}
    </>
  );
}
