import { db } from "./db";

export const EXERCISE_TYPES = [
  { value: "barbell", label: "Barbell" },
  { value: "dumbbell", label: "Dumbbell" },
  { value: "machine", label: "Machine (weight stack)" },
  { value: "plate2", label: "Machine (plate-loaded, 2 sides)" },
  { value: "plate1", label: "Machine (plate-loaded, 1 side)" },
  { value: "cable", label: "Cable" },
  { value: "bodyweight", label: "Bodyweight" },
  { value: "other", label: "Other" },
];

export function typeLabel(value) {
  return EXERCISE_TYPES.find((t) => t.value === value)?.label ?? "Other";
}

export async function getAllExercises() {
  const all = await db.exercises.toArray();
  return all.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

export async function getExercise(id) {
  return (await db.exercises.get(id)) ?? null;
}

export async function addExercise({ name, description, type, image, muscles, repRange, basePulleys }) {
  const now = Date.now();
  return db.exercises.add({
    name: name.trim(),
    description: description.trim(),
    type,
    muscles: muscles ?? [],
    repRange: repRange ?? null, // { min, max }, or null = use the default from Settings
    basePulleys: basePulleys ?? null, // cables: base station, 2 or 4 pulleys (null = the one used most)
    image: image ?? null, // a compressed JPEG Blob, or null
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateExercise(id, { name, description, type, image, muscles, repRange, basePulleys }) {
  return db.exercises.update(id, {
    name: name.trim(),
    description: description.trim(),
    type,
    muscles: muscles ?? [],
    repRange: repRange ?? null, // { min, max }, or null = use the default from Settings
    basePulleys: basePulleys ?? null, // cables: base station, 2 or 4 pulleys (null = the one used most)
    image: image ?? null,
    updatedAt: Date.now(),
  });
}

export async function deleteExercise(id) {
  return db.exercises.delete(id);
}
