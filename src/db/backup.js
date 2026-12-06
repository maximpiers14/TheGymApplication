import { db } from "./db";
import { EXERCISE_TYPES } from "./exercises";
import { MUSCLE_GROUPS } from "./muscles";
import { getSettings } from "./settings";
import { uid } from "./workouts";
import { formatWeightDetail } from "../utils/format";
import { parseWeight } from "../utils/barbell";
import { toKey } from "../utils/dates";
import { parseCSV, toCSV } from "../utils/csv";
import { rangeFromText } from "../utils/repRange";
import { PULLEY_OPTIONS, unconvertCableSet } from "../utils/cable";

/*
  One CSV file with everything. The "kind" column says what a row is:
    exercise : one of your exercises (name, equipment, muscles, explanation in "notes",
               own rep range in "reprange", e.g. 5-8)
    set      : one logged set of a finished workout
    body     : one day with body weight and/or calories
  "details" is for reading only; "setup" holds the exact plates / cable setup
  (as JSON) so an import gives back exactly the same sets.
*/
export const COLUMNS = [
  "kind", "date", "time", "workout", "exercise", "equipment", "muscles", "set",
  "reps", "weight", "unit", "details", "bodyweight", "calories", "notes", "setup", "reprange",
];

const pad = (n) => String(n).padStart(2, "0");
const timeOf = (ts) => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

// ---------------------------------------------------------------- export

export async function exportCSV() {
  const [exercises, workouts, days] = await Promise.all([
    db.exercises.toArray(),
    db.workouts.where("status").equals("finished").toArray(),
    db.daily.orderBy("date").toArray(),
  ]);
  const musclesById = new Map(exercises.map((e) => [e.id, e.muscles ?? []]));
  const rows = [COLUMNS];
  const row = (values) => rows.push(COLUMNS.map((c) => values[c] ?? ""));

  exercises.sort((a, b) => a.name.localeCompare(b.name));
  for (const ex of exercises) {
    row({ kind: "exercise", exercise: ex.name, equipment: ex.type, muscles: (ex.muscles ?? []).join("|"), notes: ex.description,
      reprange: ex.repRange ? `${ex.repRange.min}-${ex.repRange.max}` : "",
      setup: ex.basePulleys ? JSON.stringify({ basePulleys: ex.basePulleys }) : "" });
  }

  workouts.sort((a, b) => a.date - b.date);
  let sets = 0;
  for (const w of workouts) {
    for (const entry of w.entries) {
      entry.sets.forEach((s, i) => {
        const setup = {};
        for (const key of ["barWeight", "plates", "sides", "cable"]) if (s[key] != null) setup[key] = s[key];
        row({
          kind: "set", date: toKey(w.date), time: timeOf(w.date), workout: w.name ?? "",
          exercise: entry.exerciseName, equipment: entry.exerciseType,
          muscles: (musclesById.get(entry.exerciseId) ?? []).join("|"),
          set: i + 1, reps: s.reps, weight: s.weight, unit: w.unit,
          details: formatWeightDetail(s, entry.exerciseType),
          setup: Object.keys(setup).length ? JSON.stringify(setup) : "",
        });
        sets += 1;
      });
    }
  }

  for (const d of days) {
    row({ kind: "body", date: d.date, unit: d.unit, bodyweight: d.weight, calories: d.calories });
  }

  // The byte order mark (﻿) makes Excel read special characters correctly.
  return {
    text: "﻿" + toCSV(rows),
    counts: { exercises: exercises.length, workouts: workouts.length, sets, days: days.length },
  };
}

// ---------------------------------------------------------------- import helpers

const norm = (text) => String(text ?? "").trim().toLowerCase();

/** "" → null, "80,5" → 80.5, rubbish → null */
function numberCell(text) {
  return String(text ?? "").trim() === "" ? null : parseWeight(text);
}

/** "2026-12-01", "2026/12/01", "1-12-2026", "1/12/2026" or "1.12.2026" → "2026-12-01" */
export function parseDateCell(text) {
  const t = String(text ?? "").trim();
  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  let y, mo, d;
  if (m) [, y, mo, d] = m;
  else if ((m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) [, d, mo, y] = m;
  else return null;
  const date = new Date(Number(y), Number(mo) - 1, Number(d));
  if (date.getMonth() !== Number(mo) - 1) return null; // e.g. 31-02
  return toKey(date);
}

function parseTime(text) {
  const m = String(text ?? "").trim().match(/^(\d{1,2})[:.](\d{2})/);
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? [Number(m[1]), Number(m[2])] : [12, 0];
}

function parseType(text) {
  const t = norm(text);
  if (t === "stack") return "machine"; // old name
  return EXERCISE_TYPES.find((x) => x.value === t || norm(x.label) === t)?.value ?? null;
}

const ALL_MUSCLES = MUSCLE_GROUPS.flatMap((g) => g.muscles);
function parseMuscles(text) {
  const found = String(text ?? "").split(/[|·,;]/).map(norm).filter(Boolean)
    .map((t) => ALL_MUSCLES.find((m) => m.id === t || norm(m.label) === t)?.id)
    .filter(Boolean);
  return [...new Set(found)];
}

/** The base cable station from an exercise row's "setup" cell, e.g. {"basePulleys":4}. */
function basePulleysOf(text) {
  try {
    const p = JSON.parse(text)?.basePulleys;
    return PULLEY_OPTIONS.includes(p) ? p : null;
  } catch {
    return null;
  }
}

function parseSetup(text) {
  try {
    const s = JSON.parse(text);
    const out = {};
    if (typeof s.barWeight === "number") out.barWeight = s.barWeight;
    if (Array.isArray(s.plates)) out.plates = s.plates.filter((p) => typeof p === "number");
    if (s.sides === 1 || s.sides === 2) out.sides = s.sides;
    if (s.cable && typeof s.cable === "object" && typeof s.cable.stack === "number") {
      out.cable = {
        stack: s.cable.stack,
        addOns: Array.isArray(s.cable.addOns) ? s.cable.addOns.filter((p) => typeof p === "number") : [],
        pulleys: s.cable.pulleys ?? null,
      };
    }
    return out;
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------- import

/**
 * Reads a CSV and works out what would change, without saving anything yet.
 * Returns a plan with a summary; pass it to applyImport() to save.
 */
export async function prepareImport(text) {
  const rows = parseCSV(text);
  if (rows.length === 0) throw new Error("The file is empty.");
  const header = rows[0].map(norm);
  const col = Object.fromEntries(COLUMNS.map((c) => [c, header.indexOf(c)]));
  if (col.kind < 0) throw new Error('This is not a Gym Tracker CSV: the "kind" column is missing.');
  const get = (r, c) => (col[c] >= 0 ? (r[col[c]] ?? "").trim() : "");

  const settings = await getSettings();
  const unitOf = (r) => (["kg", "lb"].includes(norm(get(r, "unit"))) ? norm(get(r, "unit")) : settings.unit);

  const existing = await db.exercises.toArray();
  const byName = new Map(existing.map((e) => [norm(e.name), e]));
  const newExercises = new Map(); // lower-case name → exercise to add
  let skippedRows = 0;

  // An exercise used by the file: an existing one, or a new one to create.
  function useExercise(name, r) {
    const key = norm(name);
    if (byName.has(key)) return byName.get(key);
    if (!newExercises.has(key)) {
      newExercises.set(key, {
        name: name.trim(), description: get(r, "notes"),
        type: parseType(get(r, "equipment")) ?? "other",
        muscles: parseMuscles(get(r, "muscles")), image: null,
        repRange: rangeFromText(get(r, "reprange")),
        basePulleys: basePulleysOf(get(r, "setup")),
      });
    }
    return newExercises.get(key);
  }

  const workoutGroups = new Map(); // "date|time|name" → { date, unit, name, entries: Map }
  const bodyRows = new Map(); // date → { weight, calories, unit }

  for (const r of rows.slice(1)) {
    const kind = norm(get(r, "kind"));
    if (kind === "exercise") {
      if (get(r, "exercise")) useExercise(get(r, "exercise"), r);
      else skippedRows++;
    } else if (kind === "set") {
      const date = parseDateCell(get(r, "date"));
      const name = get(r, "exercise");
      const reps = Math.round(numberCell(get(r, "reps")) ?? 0);
      if (!date || !name || reps <= 0) { skippedRows++; continue; }
      const exercise = useExercise(name, r);
      const [h, m] = parseTime(get(r, "time"));
      const [y, mo, d] = date.split("-").map(Number);
      const start = new Date(y, mo - 1, d, h, m).getTime();
      const workoutName = get(r, "workout");
      const key = `${start}|${norm(workoutName)}`;
      if (!workoutGroups.has(key)) {
        workoutGroups.set(key, { date: start, unit: unitOf(r), name: workoutName || null, entries: new Map() });
      }
      const group = workoutGroups.get(key);
      if (!group.entries.has(norm(name))) {
        group.entries.set(norm(name), { exercise, type: parseType(get(r, "equipment")) ?? exercise.type, sets: [] });
      }
      // unconvertCableSet: older files had cable weights recalculated to 2 pulleys.
      group.entries.get(norm(name)).sets.push(unconvertCableSet({
        order: numberCell(get(r, "set")) ?? group.entries.get(norm(name)).sets.length + 1,
        reps,
        weight: numberCell(get(r, "weight")),
        ...parseSetup(get(r, "setup")),
      }));
    } else if (kind === "body") {
      const date = parseDateCell(get(r, "date"));
      const weight = numberCell(get(r, "bodyweight"));
      const calories = numberCell(get(r, "calories"));
      if (!date || (weight == null && calories == null)) { skippedRows++; continue; }
      bodyRows.set(date, { weight, calories: calories == null ? null : Math.round(calories), unit: unitOf(r) });
    } else {
      skippedRows++;
    }
  }

  // Skip workouts that are already in the app (same start minute and name).
  const finished = await db.workouts.where("status").equals("finished").toArray();
  const have = new Set(finished.map((w) => `${Math.floor(w.date / 60000) * 60000}|${norm(w.name)}`));
  const workouts = [];
  let duplicateWorkouts = 0;
  let sets = 0;
  for (const [key, g] of workoutGroups) {
    if (have.has(key)) { duplicateWorkouts++; continue; }
    workouts.push(g);
    for (const e of g.entries.values()) sets += e.sets.length;
  }

  // Body days: skip the ones that would not change anything.
  const oldDays = new Map((await db.daily.toArray()).map((d) => [d.date, d]));
  const existingDays = new Set(oldDays.keys());
  const days = [...bodyRows.entries()]
    .map(([date, v]) => ({ date, ...v }))
    .filter((d) => {
      const old = oldDays.get(d.date);
      return !old || (d.weight != null && d.weight !== old.weight) || (d.calories != null && d.calories !== old.calories);
    });

  return {
    newExercises: [...newExercises.values()],
    workouts,
    days,
    summary: {
      newExercises: newExercises.size,
      workouts: workouts.length,
      sets,
      duplicateWorkouts,
      newDays: days.filter((d) => !existingDays.has(d.date)).length,
      updatedDays: days.filter((d) => existingDays.has(d.date)).length,
      skippedRows,
    },
  };
}

/** Saves a plan from prepareImport(), all at once (nothing is saved if something fails). */
export async function applyImport(plan) {
  await db.transaction("rw", db.exercises, db.workouts, db.daily, async () => {
    const now = Date.now();
    for (const ex of plan.newExercises) {
      ex.id = await db.exercises.add({ ...ex, createdAt: now, updatedAt: now });
    }

    for (const g of plan.workouts) {
      const entries = [...g.entries.values()].map((e) => ({
        id: uid(),
        exerciseId: e.exercise.id,
        exerciseName: e.exercise.name,
        exerciseType: e.type,
        previous: "",
        sets: [...e.sets].sort((a, b) => a.order - b.order).map(({ order, ...s }) => ({
          id: uid(), targetReps: "", barWeight: null, plates: null, sides: null, cable: null, ...s,
        })),
      }));
      await db.workouts.add({
        date: g.date, endedAt: g.date, status: "finished", unit: g.unit,
        name: g.name, templateId: null, entries,
      });
    }

    // A day in the file replaces that day; an empty cell keeps what you had.
    for (const d of plan.days) {
      const old = await db.daily.get(d.date);
      await db.daily.put({
        date: d.date,
        weight: d.weight ?? old?.weight ?? null,
        calories: d.calories ?? old?.calories ?? null,
        unit: d.unit ?? old?.unit,
      });
    }
  });
}
