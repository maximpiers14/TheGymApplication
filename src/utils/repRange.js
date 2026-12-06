// Rep ranges for progressive overload: e.g. 8–12 reps.
// Reached the top of the range last time → add weight today. Below the bottom → take weight off.
// (Not during the workout: when you train to failure, later sets have fewer reps.)
import { formatWeight } from "./barbell";
import { baseStationFor, onBaseStation, pulleyFactor } from "./cable";
import { bestOf, isBetterSet } from "../db/workouts";

export const REP_LIMIT = 100;

/** The range for an exercise (its own, or the default), or null when the feature is off. */
export function repRangeFor(exercise, settings) {
  if (!settings?.repRangeOn) return null;
  return exercise?.repRange ?? { min: settings.repMin, max: settings.repMax };
}

/** "8–12", or "8" when both are the same. */
export const formatRange = (r) => (r.min === r.max ? `${r.min}` : `${r.min}–${r.max}`);

/** Reads "5" and "8" from two boxes. Returns { range } or { error }. */
export function parseRange(minText, maxText) {
  const min = Number(String(minText).trim());
  const max = Number(String(maxText).trim());
  const ok = (n) => Number.isInteger(n) && n >= 1 && n <= REP_LIMIT;
  if (!ok(min) || !ok(max)) return { error: `Use whole numbers from 1 to ${REP_LIMIT}.` };
  if (min > max) return { error: "The first number can't be bigger than the second." };
  return { range: { min, max } };
}

/** "5-8" (from a CSV file) → { min, max } or null */
export function rangeFromText(text) {
  const m = String(text ?? "").match(/^\s*(\d{1,3})\s*[-–]\s*(\d{1,3})\s*$/);
  return m ? parseRange(m[1], m[2]).range ?? null : null;
}

// ---------------------------------------------------------------- advice for today

/**
 * Everything the workout screen shows about an exercise, from earlier sessions:
 * { range, base, best, last, advice, factor }
 *  - base: the cable's base station (2/4 pulleys), or null
 *  - best: your best set ever (on the base station)
 *  - last: the latest session (with sets on the base station): { date, sets }
 *  - advice: { direction: "up" | "down" | "ok", text } for today, from the top set of `last`
 *  - factor: how much heavier 2 pulleys is than 4 (cables only)
 * sessions: newest first, [{ date, sets }] (from getSessionsByExercise).
 */
export function exerciseCoach({ exercise, type, sessions = [], settings, unit }) {
  const kind = type ?? exercise?.type;
  const range = repRangeFor(exercise, settings);
  const base = baseStationFor({ ...exercise, type: kind }, sessions);
  const counting = sessions
    .map((s) => ({ ...s, sets: s.sets.filter((set) => onBaseStation(set, base)) }))
    .filter((s) => s.sets.length > 0);
  const best = counting.reduce((b, s) => {
    const top = bestOf(s.sets);
    return top && (!b || isBetterSet(top, b)) ? top : b;
  }, null);
  const last = counting[0] ?? null;
  const factor = base ? pulleyFactor(sessions, settings?.pulleyDifference) : null;
  const advice = range && last ? adviceFor(bestOf(last.sets), range, kind, settings, unit) : null;
  return { range, base, best, last, advice, factor };
}

/** How much to go up or down: the smallest plates, the dumbbell step, … (null = one step on the stack). */
function weightStep(type, settings, unit) {
  if (!settings || settings.unit !== unit) return null;
  const smallest = (list) => (list?.length ? Math.min(...list) : null);
  if (type === "barbell" || type === "plate2") return smallest(settings.plates) && smallest(settings.plates) * 2;
  if (type === "plate1") return smallest(settings.plates);
  if (type === "dumbbell") return settings.dumbbellStep || null;
  return null;
}

/** Advice for today from last time's top set. */
export function adviceFor(top, range, type, settings, unit) {
  if (!top || !range) return null;
  const reps = Number(top.reps) || 0;
  const w = Number(top.weight) || 0;
  const did = w ? `${formatWeight(w)} ${unit} × ${reps}` : `${reps} reps`;
  const step = weightStep(type, settings, unit);
  const stack = type === "cable" || type === "machine" || type === "stack";
  if (!w || type === "bodyweight") {
    if (reps >= range.max) return { direction: "up", text: `↑ Last time ${did}: make it a bit harder today (add weight).` };
    if (reps < range.min) return { direction: "down", text: `↓ Last time ${did}: make it a bit easier today.` };
    return { direction: "ok", text: `✓ Last time ${did}: same again, aim for ${range.max} reps.` };
  }
  if (reps >= range.max) {
    const what = step ? `try ${formatWeight(w + step)} ${unit} today` : stack ? "go up one step on the stack today" : "go up a bit in weight today";
    return { direction: "up", text: `↑ Last time ${did}, top of your range: ${what}.` };
  }
  if (reps < range.min) {
    const what = step && w - step > 0 ? `try ${formatWeight(w - step)} ${unit} today` : stack ? "go down one step on the stack today" : "go down a bit in weight today";
    return { direction: "down", text: `↓ Last time ${did}, under ${range.min} reps: ${what}.` };
  }
  return { direction: "ok", text: `✓ Last time ${did}: keep ${formatWeight(w)} ${unit}, aim for ${range.max} reps.` };
}
