import { formatWeight } from "./barbell";

export function formatDate(ts, options = { weekday: "short", day: "numeric", month: "short" }) {
  return new Date(ts).toLocaleDateString(undefined, options);
}

/** "100×5" or "×12" for bodyweight. */
export function formatSet(set) {
  return set.weight ? `${formatWeight(set.weight)}×${set.reps || 0}` : `×${set.reps || 0}`;
}

/** The small line under a set's weight: how the weight was made. */
export function formatWeightDetail(set, exerciseType) {
  if (set.cable) {
    const c = set.cable;
    const addOns = c.addOns?.length ? ` + ${c.addOns.map(formatWeight).join(" + ")}` : "";
    if (!c.pulleys) return `stack ${formatWeight(c.stack)}${addOns}`; // weight stack machine
    const pulleys = `${c.pulleys} ${c.pulleys === 1 ? "pulley" : "pulleys"}`;
    return `stack ${formatWeight(c.stack)}${addOns} · ${pulleys}`;
  }
  if (set.plates) {
    return exerciseType === "barbell" ? `bar ${formatWeight(set.barWeight)}` : `start ${formatWeight(set.barWeight)}`;
  }
  if (exerciseType === "dumbbell" && set.weight != null) return "each";
  return "";
}

/** plural(1, "set") → "1 set", plural(3, "set") → "3 sets" */
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
