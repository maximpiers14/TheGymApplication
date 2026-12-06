import { sumPlates } from "./barbell";

/*
  Cable stations.
  The weight you save is exactly what is on the stack (stack + extra plates).
  A cable with 2 pulleys feels heavier than one with 4 pulleys at the same number,
  so each cable exercise has a "base station" (2 or 4 pulleys):
  - only sets on the base station count as your best / for the rep advice;
  - on the other station the app estimates what weight to pick.
  The estimate uses your own sets of that exercise when you have used both stations,
  otherwise the setting "2 pulleys feels ...% heavier" (default 10%).
*/

export const PULLEY_OPTIONS = [2, 4];
export const DEFAULT_PULLEYS = 2;
export const DEFAULT_PULLEY_DIFFERENCE = 10; // % that 2 pulleys feels heavier than 4

const round = (n) => Math.round(n * 1000) / 1000;

/** What is on the stack: the pinned stack weight plus add-on plates. */
export function stackTotal({ stack, addOns }) {
  return round(stack + sumPlates(addOns ?? []));
}

/** The weight to save for a cable or weight stack: what is on the stack. */
export const cableWeight = (cable) => stackTotal(cable);

/**
 * Before this version, cable weights were saved recalculated to 2 pulleys
 * (stack × pulleys ÷ 2). Returns the set with the real stack weight instead.
 */
export function unconvertCableSet(set) {
  const c = set?.cable;
  if (!c || typeof c.stack !== "number") return set;
  const { convert, ...cable } = c; // eslint-disable-line no-unused-vars -- the old setting is dropped
  return { ...set, cable, weight: stackTotal(cable) };
}

/** The station of a set: 2 or 4 (pulleys), or null when it's not a cable set. */
export const stationOf = (set) => (set?.cable?.pulleys ? set.cable.pulleys : null);

export const stationLabel = (pulleys) => `${pulleys} ${pulleys === 1 ? "pulley" : "pulleys"}`;

/** Does this set count for records / advice? Sets on another cable station don't. */
export const onBaseStation = (set, base) => !base || stationOf(set) == null || stationOf(set) === base;

/**
 * The base station of a cable exercise: the one you chose, otherwise the one you use most.
 * sessions: [{ sets }] (any order). Returns null for exercises that are not cables.
 */
export function baseStationFor(exercise, sessions = []) {
  if (!exercise || exercise.type !== "cable") return null;
  if (PULLEY_OPTIONS.includes(exercise.basePulleys)) return exercise.basePulleys;
  return mostUsedStation(sessions) ?? DEFAULT_PULLEYS;
}

export function mostUsedStation(sessions) {
  const count = new Map();
  for (const s of sessions) {
    for (const set of s.sets) {
      const p = stationOf(set);
      if (p) count.set(p, (count.get(p) ?? 0) + 1);
    }
  }
  let best = null;
  for (const [p, n] of count) if (best === null || n > count.get(best)) best = p;
  return best;
}

/** Estimated one-rep max (Epley). */
const oneRepMax = (weight, reps) => (reps <= 1 ? weight : weight * (1 + reps / 30));

/** The best set (highest estimated 1-rep max) of some sets, or null. */
function strongest(sets) {
  let best = null;
  for (const s of sets) {
    const w = Number(s.weight) || 0;
    const r = Number(s.reps) || 0;
    if (w <= 0 || r <= 0) continue;
    const e = oneRepMax(w, r);
    if (!best || e > best.e1rm) best = { weight: w, reps: r, e1rm: e };
  }
  return best;
}

/**
 * How much heavier 1 kg on 2 pulleys is than 1 kg on 4 pulleys, e.g. 1.10.
 * Learned from your own sessions when you used both stations (each session on one
 * station is compared with the closest session on the other), else the setting.
 * sessions: [{ date, sets }]
 */
export function pulleyFactor(sessions, settingPercent = DEFAULT_PULLEY_DIFFERENCE) {
  const fallback = 1 + (Number(settingPercent) || 0) / 100;
  const byStation = { 2: [], 4: [] };
  for (const s of sessions) {
    for (const p of PULLEY_OPTIONS) {
      const best = strongest(s.sets.filter((set) => stationOf(set) === p));
      if (best) byStation[p].push({ date: s.date, e1rm: best.e1rm });
    }
  }
  if (!byStation[2].length || !byStation[4].length) return { factor: fallback, learned: false };
  // Compare each of the (up to 3) latest sessions on the less-used station with the
  // closest session on the other one.
  const [few, many] = byStation[2].length <= byStation[4].length ? [2, 4] : [4, 2];
  const ratios = [...byStation[few]].sort((a, b) => b.date - a.date).slice(0, 3).map((s) => {
    const other = byStation[many].reduce((a, b) => (Math.abs(b.date - s.date) < Math.abs(a.date - s.date) ? b : a));
    // ratio = (strength on 4) / (strength on 2) at the same effort
    return few === 2 ? other.e1rm / s.e1rm : s.e1rm / other.e1rm;
  });
  const factor = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  if (!(factor > 0.5 && factor < 2)) return { factor: fallback, learned: false };
  return { factor, learned: true };
}

/**
 * The weight to try on another station, for the same number of reps.
 * from: { weight, reps } on station `fromPulleys`; factor from pulleyFactor().
 */
export function estimateOnStation(from, fromPulleys, toPulleys, factor) {
  if (!from || fromPulleys === toPulleys) return from?.weight ?? null;
  // Weight on 4 pulleys = weight on 2 pulleys × factor.
  const w = fromPulleys === 2 ? from.weight * factor : from.weight / factor;
  return Math.round(w * 10) / 10;
}
