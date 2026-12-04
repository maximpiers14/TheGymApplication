import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { deleteTemplate, getTemplate, saveTemplate } from "../db/templates";
import { getAllExercises, typeLabel } from "../db/exercises";
import ExercisePicker from "../components/workout/ExercisePicker";
import ExerciseImage from "../components/ExerciseImage";

const MAX_SETS = 20;

// Create (/templates/new) or edit (/templates/:id/edit) a saved workout.
export default function TemplateEdit() {
  const params = useParams();
  const isEdit = params.id !== undefined;
  const id = Number(params.id);
  const navigate = useNavigate();
  const allExercises = useLiveQuery(getAllExercises, []);

  const [template, setTemplate] = useState(isEdit ? null : { name: "", exercises: [] });
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    getTemplate(id).then((t) => {
      if (!t) navigate("/workout", { replace: true });
      else setTemplate(t);
    });
  }, [isEdit, id, navigate]);

  if (!template) return null;

  const items = template.exercises;
  const setItems = (fn) => setTemplate((t) => ({ ...t, exercises: fn(t.exercises) }));
  const exerciseFor = (exerciseId) => allExercises?.find((e) => e.id === exerciseId);

  function move(index, delta) {
    setItems((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });
  }

  const changeSets = (index, delta) =>
    setItems((list) =>
      list.map((item, i) => (i === index ? { ...item, sets: Math.min(MAX_SETS, Math.max(1, item.sets + delta)) } : item))
    );

  function addExercise(exercise) {
    setPicking(false);
    setError("");
    setItems((list) => [...list, { exerciseId: exercise.id, exerciseName: exercise.name, sets: 3 }]);
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!template.name.trim()) return setError("Give this workout a name, e.g. “Push day”.");
    if (items.length === 0) return setError("Add at least one exercise.");
    setSaving(true);
    await saveTemplate(template);
    navigate("/workout", { replace: true });
  }

  async function handleDelete() {
    if (!window.confirm(`Delete the saved workout “${template.name}”? Your past workouts are kept.`)) return;
    await deleteTemplate(id);
    navigate("/workout", { replace: true });
  }

  return (
    <section>
      <Link to="/workout" className="back">‹ Cancel</Link>
      <h1>{isEdit ? "Edit saved workout" : "New saved workout"}</h1>

      <form className="form" onSubmit={handleSave}>
        <label className="field">
          <span className="label">Name</span>
          <input className="input" value={template.name} maxLength={40} placeholder="e.g. Push day"
            onChange={(e) => { setTemplate((t) => ({ ...t, name: e.target.value })); setError(""); }} />
        </label>

        <div className="field">
          <span className="label">Exercises (in order)</span>
          {items.length === 0 && <p className="muted small">No exercises yet.</p>}
          <ul className="card-list">
            {items.map((item, i) => {
              const exercise = exerciseFor(item.exerciseId);
              return (
                <li key={`${item.exerciseId}-${i}`} className="template-item">
                  <span className="template-index">{i + 1}</span>
                  <ExerciseImage blob={exercise?.image} name={item.exerciseName} className="thumb thumb-small" />
                  <div className="card-text">
                    <span className="card-title">{exercise?.name ?? item.exerciseName}</span>
                    {exercise ? (
                      <span className="badge">{typeLabel(exercise.type)}</span>
                    ) : (
                      <span className="error small">Exercise deleted: will be skipped</span>
                    )}
                    <div className="stepper">
                      <button type="button" aria-label="Fewer sets" onClick={() => changeSets(i, -1)}
                        disabled={item.sets <= 1}>−</button>
                      <span>{item.sets} {item.sets === 1 ? "set" : "sets"}</span>
                      <button type="button" aria-label="More sets" onClick={() => changeSets(i, 1)}
                        disabled={item.sets >= MAX_SETS}>+</button>
                    </div>
                  </div>
                  <div className="template-item-actions">
                    <button type="button" className="icon-btn icon-btn-small" aria-label="Move up"
                      onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                    <button type="button" className="icon-btn icon-btn-small" aria-label="Move down"
                      onClick={() => move(i, 1)} disabled={i === items.length - 1}>↓</button>
                    <button type="button" className="icon-btn icon-btn-small btn-danger" aria-label="Remove"
                      onClick={() => setItems((list) => list.filter((_, j) => j !== i))}>×</button>
                  </div>
                </li>
              );
            })}
          </ul>
          <button type="button" className="btn btn-block add-exercise" onClick={() => setPicking(true)}>
            + Add exercise
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
        {isEdit && (
          <button type="button" className="btn btn-block btn-danger discard" onClick={handleDelete}>
            Delete saved workout
          </button>
        )}
      </form>

      {picking && <ExercisePicker onPick={addExercise} onClose={() => setPicking(false)} />}
    </section>
  );
}
