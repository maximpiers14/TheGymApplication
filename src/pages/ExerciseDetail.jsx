import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { deleteExercise, getExercise, typeLabel } from "../db/exercises";
import ExerciseImage from "../components/ExerciseImage";
import ExerciseProgress from "../components/ExerciseProgress";

export default function ExerciseDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const exercise = useLiveQuery(() => getExercise(id), [id]);

  if (exercise === undefined) return null; // still loading
  if (exercise === null) {
    return (
      <section>
        <Link to="/exercises" className="back">‹ Exercises</Link>
        <p className="muted">This exercise doesn’t exist anymore.</p>
      </section>
    );
  }

  async function handleDelete() {
    if (!window.confirm(`Delete “${exercise.name}”? This can’t be undone.`)) return;
    await deleteExercise(id);
    navigate("/exercises", { replace: true });
  }

  return (
    <section>
      <Link to="/exercises" className="back">‹ Exercises</Link>

      <ExerciseImage blob={exercise.image} name={exercise.name} className="hero" />

      <h1>{exercise.name}</h1>
      <span className="badge">{typeLabel(exercise.type)}</span>

      <h2 className="section-title">How to do it</h2>
      {exercise.description ? (
        <p className="description">{exercise.description}</p>
      ) : (
        <p className="muted">No explanation added.</p>
      )}

      <ExerciseProgress exerciseId={id} />

      <div className="actions">
        <Link to={`/exercises/${id}/edit`} className="btn">Edit</Link>
        <button type="button" className="btn btn-danger" onClick={handleDelete}>Delete</button>
      </div>
    </section>
  );
}
