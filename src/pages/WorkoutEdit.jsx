import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSettings } from "../db/settings";
import { countSets, getWorkout, isSetComplete, removeEmptySets, saveWorkout } from "../db/workouts";
import WorkoutEditor from "../components/workout/WorkoutEditor";
import { formatDate } from "../utils/format";

// Edit a finished workout. Changes are saved immediately, like during a workout.
export default function WorkoutEdit() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const settings = useSettings();
  const [workout, setWorkout] = useState(undefined);

  useEffect(() => {
    getWorkout(id).then((w) => {
      if (!w || w.status !== "finished") navigate("/history", { replace: true });
      else setWorkout(w);
    });
  }, [id, navigate]);

  useEffect(() => {
    if (workout) saveWorkout(workout);
  }, [workout]);

  if (!workout || !settings) return null;

  async function handleDone() {
    const empty = countSets(workout, (s) => !isSetComplete(s));
    if (empty && !window.confirm(`${empty} set(s) without reps will be removed. Continue?`)) return;
    await saveWorkout({ ...workout, entries: removeEmptySets(workout.entries) });
    navigate(`/history/${id}`, { replace: true });
  }

  return (
    <section>
      <header className="page-header workout-header">
        <div>
          <h1>Edit workout</h1>
          <span className="muted small">{formatDate(workout.date, { weekday: "long", day: "numeric", month: "long" })}</span>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleDone}>Done</button>
      </header>
      <WorkoutEditor workout={workout} setWorkout={setWorkout} settings={settings} />
    </section>
  );
}
