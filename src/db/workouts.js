import { db } from "./db";

/*
  A workout looks like this:
  {
    id, date (start time), endedAt, status: "active" | "finished", unit: "kg" | "lb",
    name: "Push day" | null   (when started from a saved workout)
    entries: [{
      id, exerciseId, exerciseName, exerciseType, previous: "100×5, 100×5" | "",
      sets: [{ id, reps, targetReps, weight, barWeight, plates, cable }]
      (cable = { stack, addOns, pulleys }; weight is what is on the stack)
    }]
  }
  A set counts as completed once it has reps filled in.
  targetReps is only a hint (shown in grey): what you did last time.
  The exercise name/type are copied in, so old workouts still make sense
  if you later rename or delete the exercise.
*/

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** A set is completed when it has at least 1 rep. */
export const isSetComplete = (set) => Number(set.reps) > 0;

export async function getActiveWorkout() {
  return (await db.workouts.where("status").equals("active").first()) ?? null;
}

/** Starts a workout: empty, or from a saved workout (template). */
export async function startWorkout(unit, template = null) {
  const entries = [];
  if (template) {
    for (const item of template.exercises) {
      const exercise = await db.exercises.get(item.exerciseId);
      if (!exercise) continue; // the exercise was deleted since
      entries.push(await createEntry(exercise, unit, null, item.sets));
    }
  }
  const workout = {
    date: Date.now(), endedAt: null, status: "active", unit,
    name: template?.name ?? null, templateId: template?.id ?? null, entries,
  };
  workout.id = await db.workouts.add(workout);
  return workout;
}

export function saveWorkout(workout) {
  return db.workouts.put(workout);
}

export function deleteWorkout(id) {
  return db.workouts.delete(id);
}

export async function getWorkout(id) {
  return (await db.workouts.get(id)) ?? null;
}

/** All finished workouts, newest first. */
export async function getFinishedWorkouts() {
  const finished = await db.workouts.where("status").equals("finished").toArray();
  return finished.sort((a, b) => b.date - a.date);
}

/** The most recent finished entry for an exercise, or null. */
export async function getLastEntry(exerciseId, excludeWorkoutId = null) {
  const finished = await getFinishedWorkouts();
  for (const w of finished) {
    if (w.id === excludeWorkoutId) continue;
    const entry = w.entries.find((e) => e.exerciseId === exerciseId);
    if (entry) return { ...entry, unit: w.unit };
  }
  return null;
}

/** A new, empty set. Copies the weight of "from", and its reps as a hint. */
export function newSet(from) {
  return {
    id: uid(),
    reps: "",
    targetReps: from ? from.reps || from.targetReps || "" : "",
    weight: from?.weight ?? null,
    barWeight: from?.barWeight ?? null,
    plates: from?.plates ? [...from.plates] : null,
    sides: from?.sides ?? null,
    cable: from?.cable ? { ...from.cable, addOns: [...(from.cable.addOns ?? [])] } : null,
  };
}

/**
 * Builds a new entry for an exercise, pre-filled with what you did last time.
 * setCount: how many sets (from a saved workout); default = as many as last time.
 */
export async function createEntry(exercise, unit, excludeWorkoutId = null, setCount = null) {
  const last = await getLastEntry(exercise.id, excludeWorkoutId);
  const lastSets = last && last.unit === unit ? last.sets.filter(isSetComplete) : [];
  const count = setCount ?? Math.max(1, lastSets.length);
  return {
    id: uid(),
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    exerciseType: exercise.type,
    previous: lastSets.map((s) => `${s.weight ?? 0}×${s.reps}`).join(", "),
    sets: Array.from({ length: count }, (_, i) => newSet(lastSets[i] ?? lastSets[lastSets.length - 1])),
  };
}

/** Removes sets without reps and empty exercises. */
export function removeEmptySets(entries) {
  return entries
    .map((e) => ({ ...e, sets: e.sets.filter(isSetComplete) }))
    .filter((e) => e.sets.length > 0);
}

export const countSets = (workout, test) =>
  workout.entries.reduce((n, e) => n + e.sets.filter(test).length, 0);

/** Removes empty sets and exercises, then saves as finished. */
export async function finishWorkout(workout) {
  const finished = { ...workout, entries: removeEmptySets(workout.entries), status: "finished", endedAt: Date.now() };
  await saveWorkout(finished);
  return finished;
}

export function workoutStats(workout) {
  let sets = 0;
  let volume = 0;
  for (const entry of workout.entries) {
    for (const s of entry.sets) {
      if (!isSetComplete(s)) continue;
      sets += 1;
      volume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
    }
  }
  return { exercises: workout.entries.length, sets, volume: Math.round(volume) };
}

/** Every finished session of one exercise, newest first (completed sets only). */
export async function getExerciseHistory(exerciseId) {
  const finished = await getFinishedWorkouts();
  const sessions = [];
  for (const w of finished) {
    for (const entry of w.entries) {
      if (entry.exerciseId !== exerciseId) continue;
      const sets = entry.sets.filter(isSetComplete);
      if (sets.length) sessions.push({ workoutId: w.id, date: w.date, unit: w.unit, sets });
    }
  }
  return sessions;
}

/** Is set a better than set b? Heavier wins; at the same weight, more reps wins. */
export function isBetterSet(a, b) {
  const wa = Number(a.weight) || 0;
  const wb = Number(b.weight) || 0;
  return wa !== wb ? wa > wb : (Number(a.reps) || 0) > (Number(b.reps) || 0);
}

/** The best of some sets ({ weight, reps }), or null. */
export function bestOf(sets) {
  let best = null;
  for (const s of sets) {
    if (!isSetComplete(s)) continue;
    if (!best || isBetterSet(s, best)) best = s;
  }
  return best ? { weight: best.weight, reps: Number(best.reps) } : null;
}

/**
 * Finished sessions per exercise, newest first: Map exerciseId → [{ workoutId, date, sets }]
 * (completed sets only). Only workouts in `unit`, without `excludeWorkoutId`, and
 * (when editing an old workout) only those before `before`.
 */
export async function getSessionsByExercise(unit, { excludeWorkoutId = null, before = Infinity } = {}) {
  const map = new Map();
  for (const w of await getFinishedWorkouts()) {
    if (w.id === excludeWorkoutId || w.unit !== unit || w.date >= before) continue;
    for (const entry of w.entries) {
      const sets = entry.sets.filter(isSetComplete);
      if (!sets.length) continue;
      if (!map.has(entry.exerciseId)) map.set(entry.exerciseId, []);
      map.get(entry.exerciseId).push({ workoutId: w.id, date: w.date, sets });
    }
  }
  return map;
}

/** Estimated one-rep max (Epley formula). */
export function estimate1RM(weight, reps) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0) return 0;
  return r === 1 ? w : w * (1 + r / 30);
}

/** Best numbers for one session: used for records and the progress chart. */
export function sessionBests(sets) {
  let heaviest = 0, best1RM = 0, mostReps = 0, volume = 0;
  for (const s of sets) {
    const w = Number(s.weight) || 0;
    const r = Number(s.reps) || 0;
    heaviest = Math.max(heaviest, w);
    best1RM = Math.max(best1RM, estimate1RM(w, r));
    mostReps = Math.max(mostReps, r);
    volume += w * r;
  }
  return { heaviest, best1RM: Math.round(best1RM * 10) / 10, mostReps, volume: Math.round(volume) };
}
