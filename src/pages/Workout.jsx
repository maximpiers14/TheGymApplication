import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { useSettings } from "../db/settings";
import {
  countSets, deleteWorkout, finishWorkout, getActiveWorkout, isSetComplete, saveWorkout, startWorkout, workoutStats,
} from "../db/workouts";
import { getTemplates } from "../db/templates";
import WorkoutEditor from "../components/workout/WorkoutEditor";
import StatTile from "../components/StatTile";
import Sheet from "../components/Sheet";
import { confirmDialog } from "../ui/dialog";
import { formatDate, plural } from "../utils/format";

export default function Workout() {
  const settings = useSettings();
  const [workout, setWorkout] = useState(undefined); // undefined = loading, null = none active
  const [lastSummary, setLastSummary] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Load the workout in progress (if any) when the page opens.
  useEffect(() => {
    getActiveWorkout().then(setWorkout);
  }, []);

  // Save after EVERY change, so nothing is lost if the app closes.
  useEffect(() => {
    if (workout?.status === "active") saveWorkout(workout);
  }, [workout]);

  if (workout === undefined || !settings) return null;

  if (!workout) {
    return (
      <StartScreen
        summary={lastSummary}
        onStart={async (template) => {
          setLastSummary(null);
          setWorkout(await startWorkout(settings.unit, template));
        }}
      />
    );
  }

  async function handleFinish() {
    if (countSets(workout, isSetComplete) === 0) {
      const ok = await confirmDialog({
        title: "Nothing to save",
        message: "No sets have reps filled in yet. Discard this workout?",
        confirmLabel: "Discard", cancelLabel: "Keep going", danger: true,
      });
      if (ok) await discard(true);
      return;
    }
    const empty = countSets(workout, (s) => !isSetComplete(s));
    const ok = await confirmDialog({
      title: "Finish workout?",
      message: empty
        ? `${plural(empty, "set")} without reps will be removed.`
        : "Your workout will be saved to History.",
      confirmLabel: "Finish", cancelLabel: "Keep going",
    });
    if (!ok) return;
    const finished = await finishWorkout(workout);
    setLastSummary({ ...workoutStats(finished), id: finished.id });
    setWorkout(null);
  }

  async function discard(skipConfirm = false) {
    setMenuOpen(false);
    if (!skipConfirm) {
      const ok = await confirmDialog({
        title: "Discard workout?",
        message: "Everything in this workout will be deleted.",
        confirmLabel: "Discard", cancelLabel: "Keep going", danger: true,
      });
      if (!ok) return;
    }
    await deleteWorkout(workout.id);
    setWorkout(null);
  }

  return (
    <section>
      {/* Stays at the top while you scroll, so Finish is always in reach. */}
      <header className="page-header workout-header sticky-top">
        <div className="workout-title">
          <h1>{workout.name || "Workout"}</h1>
          <span className="muted small">
            {formatDate(workout.date, { weekday: "long", day: "numeric", month: "long" })}
          </span>
        </div>
        <div className="header-actions">
          <button type="button" className="icon-btn" aria-label="More options" onClick={() => setMenuOpen(true)}>⋯</button>
          <button type="button" className="btn btn-primary" onClick={handleFinish}>Finish</button>
        </div>
      </header>

      <WorkoutEditor workout={workout} setWorkout={setWorkout} settings={settings} />

      {menuOpen && (
        <Sheet title="Workout" onClose={() => setMenuOpen(false)}>
          <div className="menu-list">
            <button type="button" className="btn btn-block btn-primary" onClick={() => { setMenuOpen(false); handleFinish(); }}>
              Finish workout
            </button>
            <button type="button" className="btn btn-block btn-danger" onClick={() => discard()}>
              Discard workout
            </button>
          </div>
        </Sheet>
      )}
    </section>
  );
}


function StartScreen({ summary, onStart }) {
  const templates = useLiveQuery(getTemplates, []);
  const [starting, setStarting] = useState(false);

  async function start(template = null) {
    if (starting) return;
    setStarting(true);
    await onStart(template);
  }

  return (
    <section>
      <h1>Workout</h1>

      {summary && (
        <div className="summary">
          <h2>Workout saved ✓</h2>
          <div className="stats stats-3">
            <StatTile label="Exercises" value={summary.exercises} />
            <StatTile label="Sets" value={summary.sets} />
            <StatTile label="Volume" value={summary.volume.toLocaleString()} />
          </div>
          <Link to={`/history/${summary.id}`} className="summary-link">View workout ›</Link>
        </div>
      )}

      <header className="page-header saved-header">
        <h2 className="section-title">Saved workouts</h2>
        <Link to="/templates/new" className="btn btn-small">+ New</Link>
      </header>

      {templates?.length === 0 && (
        <p className="muted small">
          Save a workout to start it with one tap: the exercises are added in your order,
          with your number of sets and last time’s weights.
        </p>
      )}

      <ul className="card-list">
        {templates?.map((t) => (
          <li key={t.id} className="template-card">
            <button type="button" className="card card-button" onClick={() => start(t)} disabled={starting}>
              <div className="card-text">
                <span className="card-title">{t.name}</span>
                <span className="muted small template-exercises">
                  {t.exercises.map((e) => `${e.exerciseName} ×${e.sets}`).join(" · ") || "No exercises"}
                </span>
              </div>
              <span className="start-label">Start</span>
            </button>
            <Link to={`/templates/${t.id}/edit`} className="btn btn-small template-edit">Edit</Link>
          </li>
        ))}
      </ul>

      <div className="start">
        <button type="button" className="btn btn-block" onClick={() => start()} disabled={starting}>
          Start empty workout
        </button>
        <Link to="/calculator" className="btn btn-block">Plate calculator</Link>
      </div>
    </section>
  );
}
