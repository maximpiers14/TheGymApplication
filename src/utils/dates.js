// Days are stored as "YYYY-MM-DD" in local time, so a late-night entry stays on the right day.

const DAY = 86400000;

export function toKey(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12-04" → timestamp of local midnight */
export function fromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

export const todayKey = () => toKey(Date.now());

/** Adds days to a key: addDays("2026-12-04", -6) → "2026-11-28" */
export function addDays(key, days) {
  const [y, m, d] = key.split("-").map(Number);
  return toKey(new Date(y, m - 1, d + days));
}

/** Whole days from a to b. */
export const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / DAY);
