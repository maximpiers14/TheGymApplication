import { formatWeight } from "./barbell";

export function formatDate(ts, options = { weekday: "short", day: "numeric", month: "short" }) {
  return new Date(ts).toLocaleDateString(undefined, options);
}

/** "100×5" or "×12" for bodyweight. */
export function formatSet(set) {
  return set.weight ? `${formatWeight(set.weight)}×${set.reps || 0}` : `×${set.reps || 0}`;
}
