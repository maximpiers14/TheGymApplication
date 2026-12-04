import { db } from "./db";
import { isSetComplete } from "./workouts";

/*
  A saved workout (template):
  { id, name, exercises: [{ exerciseId, exerciseName, sets: 3 }], createdAt, updatedAt }
*/

export async function getTemplates() {
  const all = await db.templates.toArray();
  return all.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

export async function getTemplate(id) {
  return (await db.templates.get(id)) ?? null;
}

export async function saveTemplate(template) {
  const now = Date.now();
  return db.templates.put({
    ...template,
    name: template.name.trim(),
    createdAt: template.createdAt ?? now,
    updatedAt: now,
  });
}

export function deleteTemplate(id) {
  return db.templates.delete(id);
}

/** Makes a saved workout from a workout you did (same exercises, order and number of sets). */
export function templateFromWorkout(workout, name) {
  return {
    name,
    exercises: workout.entries
      .map((e) => ({
        exerciseId: e.exerciseId,
        exerciseName: e.exerciseName,
        sets: e.sets.filter(isSetComplete).length,
      }))
      .filter((e) => e.sets > 0),
  };
}
