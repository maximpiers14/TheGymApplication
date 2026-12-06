import Dexie from "dexie";
import { unconvertCableSet } from "../utils/cable";

// The app's local database (IndexedDB). Data stays on the device and survives restarts.
export const db = new Dexie("GymTracker");

// Only the fields listed here are indexed (searchable/sortable).
// Other fields (description, image, ...) are still saved, just not indexed.
db.version(1).stores({
  exercises: "++id, name, type, createdAt",
  workouts: "++id, date",
});

// Version 2 adds a settings table (unit, bars and plates you own).
// When you change the tables, add a NEW version: never edit an old one.
db.version(2).stores({
  exercises: "++id, name, type, createdAt",
  workouts: "++id, date",
  settings: "key",
});

// Version 3 indexes workouts by status, to quickly find the workout in progress.
db.version(3).stores({
  exercises: "++id, name, type, createdAt",
  workouts: "++id, date, status",
  settings: "key",
});

// Version 4 adds saved workouts (templates): a name + exercises in order + number of sets.
db.version(4).stores({
  exercises: "++id, name, type, createdAt",
  workouts: "++id, date, status",
  settings: "key",
  templates: "++id, name",
});

// Version 5 adds a daily log: body weight and calories, one row per day ("2026-12-04").
db.version(5).stores({
  exercises: "++id, name, type, createdAt",
  workouts: "++id, date, status",
  settings: "key",
  templates: "++id, name",
  daily: "date",
});

// Version 6: "Weight stack machine" is merged into "Machine (weight stack)" (type "machine"),
// and exercises get muscles: ["quads", "glutes", ...].
db.version(6)
  .stores({
    exercises: "++id, name, type, createdAt",
    workouts: "++id, date, status",
    settings: "key",
    templates: "++id, name",
    daily: "date",
  })
  .upgrade(async (tx) => {
    await tx.table("exercises").toCollection().modify((ex) => {
      if (ex.type === "stack") ex.type = "machine";
      if (!Array.isArray(ex.muscles)) ex.muscles = [];
    });
    await tx.table("workouts").toCollection().modify((w) => {
      for (const e of w.entries ?? []) if (e.exerciseType === "stack") e.exerciseType = "machine";
    });
  });

// Version 7: cable weights are saved as what is on the stack (before, they were
// recalculated to 2 pulleys), so different cable stations can be told apart.
db.version(7)
  .stores({
    exercises: "++id, name, type, createdAt",
    workouts: "++id, date, status",
    settings: "key",
    templates: "++id, name",
    daily: "date",
  })
  .upgrade(async (tx) => {
    await tx.table("workouts").toCollection().modify((w) => {
      for (const e of w.entries ?? []) e.sets = (e.sets ?? []).map(unconvertCableSet);
    });
  });
