import Dexie from "dexie";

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
