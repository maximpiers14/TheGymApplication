import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { getAllExercises } from "../../db/exercises";
import { createEntry, newSet } from "../../db/workouts";
import ExerciseEntry from "./ExerciseEntry";
import ExercisePicker from "./ExercisePicker";
import WeightSheet from "./WeightSheet";

/**
 * The exercises + sets of a workout, editable. Used for the workout in progress
 * and for editing a past workout.
 * setWorkout works like React's setState: pass a function (old) => new.
 */
export default function WorkoutEditor({ workout, setWorkout, settings }) {
  const exercises = useLiveQuery(getAllExercises, []);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(null); // { entryId, setId } whose weight is being edited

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

  const imageFor = (exerciseId) => exercises?.find((e) => e.id === exerciseId)?.image ?? null;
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
          image={imageFor(entry.exerciseId)}
          unit={workout.unit}
          onChangeSet={(setId, changes) => updateSet(entry.id, setId, changes)}
          onEditWeight={(setId) => setEditing({ entryId: entry.id, setId })}
          onAddSet={() =>
            updateEntry(entry.id, (e) => ({ ...e, sets: [...e.sets, newSet(e.sets[e.sets.length - 1])] }))
          }
          onRemoveSet={(setId) => updateEntry(entry.id, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) }))}
          onRemove={() => updateEntries((entries) => entries.filter((e) => e.id !== entry.id))}
          onMoveUp={index > 0 ? () => move(index, -1) : null}
          onMoveDown={index < workout.entries.length - 1 ? () => move(index, 1) : null}
        />
      ))}

      <button type="button" className="btn btn-block add-exercise" onClick={() => setPicking(true)}>
        + Add exercise
      </button>

      {picking && <ExercisePicker onPick={addExercise} onClose={() => setPicking(false)} />}

      {editingSet && (
        <WeightSheet
          set={editingSet}
          exerciseType={editingEntry.exerciseType}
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
