import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { getAllExercises, getExercise } from "../../db/exercises";
import { createEntry, getSessionsByExercise, newSet } from "../../db/workouts";
import { exerciseCoach } from "../../utils/repRange";
import ExerciseEntry from "./ExerciseEntry";
import ExercisePicker from "./ExercisePicker";
import WeightSheet from "./WeightSheet";
import ExerciseInfoSheet from "./ExerciseInfoSheet";
import { showToast } from "../../ui/toast";
import { takePendingAdd } from "../../ui/navigation";

/**
 * The exercises + sets of a workout, editable. Used for the workout in progress
 * and for editing a past workout.
 * setWorkout works like React's setState: pass a function (old) => new.
 */
export default function WorkoutEditor({ workout, setWorkout, settings }) {
  const exercises = useLiveQuery(getAllExercises, []);
  // Earlier sessions per exercise (not this workout; for an old workout: only what came before it).
  // Used for the best set, the advice for today and the cable station estimate.
  const before = workout.status === "finished" ? workout.date : Infinity;
  const sessions = useLiveQuery(
    () => getSessionsByExercise(workout.unit, { excludeWorkoutId: workout.id, before }),
    [workout.unit, workout.id, before]
  );
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(null); // { entryId, setId } whose weight is being edited
  const [infoFor, setInfoFor] = useState(null); // exerciseId whose explanation is shown
  const navigate = useNavigate();

  const updateEntries = (fn) => setWorkout((w) => ({ ...w, entries: fn(w.entries) }));
  const updateEntry = (entryId, fn) =>
    updateEntries((entries) => entries.map((e) => (e.id === entryId ? fn(e) : e)));
  const updateSet = (entryId, setId, changes) =>
    updateEntry(entryId, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...changes } : s)) }));

  function move(index, delta) {
    updateEntries((entries) => {
      const next = [...entries];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });
  }

  async function addExercise(exercise) {
    setPicking(false);
    const entry = await createEntry(exercise, workout.unit, workout.id);
    updateEntries((entries) => [...entries, entry]);
  }

  // Back from "+ New exercise" in the Add exercise panel: add the new exercise.
  useEffect(() => {
    const id = takePendingAdd();
    if (id) getExercise(id).then((exercise) => exercise && addExercise(exercise));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Deleting is instant, with a few seconds to undo it.
  function removeSet(entryId, setId) {
    const entry = workout.entries.find((e) => e.id === entryId);
    const index = entry.sets.findIndex((s) => s.id === setId);
    const removed = entry.sets[index];
    updateEntry(entryId, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) }));
    showToast({
      text: `Set ${index + 1} deleted`,
      actionLabel: "Undo",
      onAction: () => updateEntry(entryId, (e) => {
        const sets = [...e.sets];
        sets.splice(index, 0, removed);
        return { ...e, sets };
      }),
    });
  }

  function removeEntry(entryId) {
    const index = workout.entries.findIndex((e) => e.id === entryId);
    const removed = workout.entries[index];
    updateEntries((entries) => entries.filter((e) => e.id !== entryId));
    showToast({
      text: `${removed.exerciseName} removed`,
      actionLabel: "Undo",
      onAction: () => updateEntries((entries) => {
        const next = [...entries];
        next.splice(index, 0, removed);
        return next;
      }),
    });
  }

  const exerciseFor = (exerciseId) => exercises?.find((e) => e.id === exerciseId) ?? null;
  const coachFor = (entry) => exerciseCoach({
    exercise: exerciseFor(entry.exerciseId), type: entry.exerciseType,
    sessions: sessions?.get(entry.exerciseId) ?? [], settings, unit: workout.unit,
  });
  const editingEntry = editing && workout.entries.find((e) => e.id === editing.entryId);
  const editingSet = editingEntry?.sets.find((s) => s.id === editing.setId);

  return (
    <>
      {workout.entries.length === 0 && (
        <p className="muted empty-workout">Add your first exercise to get started.</p>
      )}

      {workout.entries.map((entry, index) => (
        <ExerciseEntry
          key={entry.id}
          entry={entry}
          image={exerciseFor(entry.exerciseId)?.image ?? null}
          coach={coachFor(entry)}
          unit={workout.unit}
          onChangeSet={(setId, changes) => updateSet(entry.id, setId, changes)}
          onEditWeight={(setId) => setEditing({ entryId: entry.id, setId })}
          onAddSet={() =>
            updateEntry(entry.id, (e) => ({ ...e, sets: [...e.sets, newSet(e.sets[e.sets.length - 1])] }))
          }
          onRemoveSet={(setId) => removeSet(entry.id, setId)}
          onRemove={() => removeEntry(entry.id)}
          onShowInfo={() => setInfoFor(entry.exerciseId)}
          onMoveUp={index > 0 ? () => move(index, -1) : null}
          onMoveDown={index < workout.entries.length - 1 ? () => move(index, 1) : null}
        />
      ))}

      <button type="button" className="btn btn-block add-exercise" onClick={() => setPicking(true)}>
        + Add exercise
      </button>

      {picking && (
        <ExercisePicker onPick={addExercise} onClose={() => setPicking(false)}
          onCreate={() => navigate("/exercises/new", { state: { addToWorkout: true } })} />
      )}

      {infoFor != null && (
        <ExerciseInfoSheet
          exercise={exerciseFor(infoFor)}
          name={workout.entries.find((e) => e.exerciseId === infoFor)?.exerciseName}
          coach={coachFor(workout.entries.find((e) => e.exerciseId === infoFor))}
          unit={workout.unit}
          onClose={() => setInfoFor(null)}
        />
      )}

      {editingSet && (
        <WeightSheet
          set={editingSet}
          exerciseType={editingEntry.exerciseType}
          coach={coachFor(editingEntry)}
          settings={{ ...settings, unit: workout.unit }}
          onClose={() => setEditing(null)}
          onSave={(changes) => {
            updateSet(editing.entryId, editing.setId, changes);
            setEditing(null);
          }}
        />
      )}
    </>
  );
}
