import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSettings } from "../db/settings";
import { countSets, getWorkout, isSetComplete, removeEmptySets, saveWorkout } from "../db/workouts";
import WorkoutEditor from "../components/workout/WorkoutEditor";
import { formatDate, plural } from "../utils/format";
import { useGoBack } from "../ui/navigation";
import { confirmDialog } from "../ui/dialog";

// Edit a finished workout. Changes are saved immediately, like during a workout.
export default function WorkoutEdit() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const settings = useSettings();
  const goBack = useGoBack();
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
    if (empty) {
      const ok = await confirmDialog({
        title: "Save changes?", message: `${plural(empty, "set")} without reps will be removed.`,
        confirmLabel: "Save", cancelLabel: "Keep editing",
      });
      if (!ok) return;
    }
    await saveWorkout({ ...workout, entries: removeEmptySets(workout.entries) });
    goBack(`/history/${id}`); // back to the workout you came from
  }

  return (
    <section>
      <header className="page-header workout-header sticky-top">
        <div className="workout-title">
          <h1>Edit workout</h1>
          <span className="muted small">{formatDate(workout.date, { weekday: "long", day: "numeric", month: "long" })}</span>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleDone}>Done</button>
      </header>
      <WorkoutEditor workout={workout} setWorkout={setWorkout} settings={settings} />
    </section>
  );
}
