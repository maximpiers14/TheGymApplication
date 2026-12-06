import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { deleteExercise, getExercise, typeLabel } from "../db/exercises";
import ExerciseImage from "../components/ExerciseImage";
import { MUSCLE_GROUPS } from "../db/muscles";
import ExerciseProgress from "../components/ExerciseProgress";
import { useSettings } from "../db/settings";
import { formatRange, repRangeFor } from "../utils/repRange";
import { BackLink, useGoBack } from "../ui/navigation";
import { confirmDialog } from "../ui/dialog";
import { stationLabel } from "../utils/cable";

export default function ExerciseDetail() {
  const id = Number(useParams().id);
  const goBack = useGoBack();
  const exercise = useLiveQuery(() => getExercise(id), [id]);
  const settings = useSettings();

  if (exercise === undefined) return null; // still loading
  if (exercise === null) {
    return (
      <section>
        <BackLink to="/exercises">‹ Back</BackLink>
        <p className="muted">This exercise doesn’t exist anymore.</p>
      </section>
    );
  }

  async function handleDelete() {
    const ok = await confirmDialog({
      title: `Delete “${exercise.name}”?`,
      message: "This can’t be undone. Your past workouts with this exercise are kept.",
      confirmLabel: "Delete", danger: true,
    });
    if (!ok) return;
    await deleteExercise(id);
    goBack("/exercises");
  }

  return (
    <section>
      <BackLink to="/exercises">‹ Back</BackLink>

      <ExerciseImage blob={exercise.image} name={exercise.name} className="hero" />

      <div className="title-row">
        <h1>{exercise.name}</h1>
        <Link to={`/exercises/${id}/edit`} className="btn btn-small">Edit</Link>
      </div>
      <span className="badge">{typeLabel(exercise.type)}</span>
      {repRangeFor(exercise, settings) && (
        <span className="badge">
          {formatRange(repRangeFor(exercise, settings))} reps{exercise.repRange ? "" : " (default)"}
        </span>
      )}

      {exercise.type === "cable" && exercise.basePulleys && (
        <span className="badge">Base: {stationLabel(exercise.basePulleys)}</span>
      )}

      {exercise.muscles?.length > 0 && (
        <>
          <h2 className="section-title">Muscles</h2>
          <div className="muscle-summary">
            {MUSCLE_GROUPS.filter((g) => g.muscles.some((m) => exercise.muscles.includes(m.id))).map((g) => (
              <div key={g.id}>
                <span className="muscle-group-label">{g.label}</span>
                <div className="chips">
                  {g.muscles.filter((m) => exercise.muscles.includes(m.id)).map((m) => (
                    <span key={m.id} className="chip chip-small chip-static">{m.label}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="section-title">How to do it</h2>
      {exercise.description ? (
        <p className="description">{exercise.description}</p>
      ) : (
        <p className="muted">No explanation added.</p>
      )}

      <ExerciseProgress exercise={exercise} />

      <div className="actions">
        <button type="button" className="btn btn-danger" onClick={handleDelete}>Delete exercise</button>
      </div>
    </section>
  );
}
