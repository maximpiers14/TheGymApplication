// All barbell maths lives here, separate from the UI.
// "plates" always means the plates on ONE side of the bar.

export const UNIT_DEFAULTS = {
  kg: {
    defaultBar: 20, bars: [20, 15, 10], plates: [25, 20, 15, 10, 5, 2.5, 1.25],
    dumbbellStep: 1, dumbbellMax: 50,
    cableAddOns: [0.5, 1, 1.5, 2, 2.5],
  },
  lb: {
    defaultBar: 45, bars: [45, 35, 15], plates: [45, 35, 25, 10, 5, 2.5],
    dumbbellStep: 5, dumbbellMax: 120,
    cableAddOns: [2.5, 5],
  },
};

// Works in thousandths to avoid floating point errors (0.1 + 0.2 = 0.30000000000000004).
const toMilli = (n) => Math.round(n * 1000);
const fromMilli = (n) => n / 1000;

export function sumPlates(plates) {
  return fromMilli(plates.reduce((sum, p) => sum + toMilli(p), 0));
}

/** Bar (or machine starting weight) + plates. sides = 2 for a barbell / hack squat, 1 for a T-bar. */
export function totalWeight(barWeight, plates, sides = 2) {
  return fromMilli(toMilli(barWeight) + sides * toMilli(sumPlates(plates)));
}

export function formatWeight(n) {
  return String(Math.round(n * 100) / 100);
}

/** Heaviest plates go on first (closest to the middle), like in the gym. */
export function sortPlates(plates) {
  return [...plates].sort((a, b) => b - a);
}

/**
 * Finds the plates per side needed to reach a target weight.
 * Returns { plates, achieved, exact }.
 */
export function platesForTarget(target, barWeight, availablePlates, sides = 2) {
  let remaining = Math.floor((toMilli(target) - toMilli(barWeight)) / sides);
  const plates = [];
  if (remaining > 0) {
    for (const plate of sortPlates(availablePlates)) {
      const p = toMilli(plate);
      while (p > 0 && remaining >= p) {
        plates.push(plate);
        remaining -= p;
      }
    }
  }
  const achieved = totalWeight(barWeight, plates, sides);
  return { plates, achieved, exact: toMilli(achieved) === toMilli(target) };
}

/** Parses user input, accepting both "2.5" and "2,5". Returns null if invalid. */
export function parseWeight(text) {
  const n = Number(String(text).trim().replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

// Standard competition colours for kg plates.
const KG_COLORS = {
  25: "#dc2626",
  20: "#2563eb",
  15: "#eab308",
  10: "#16a34a",
  5: "#e5e5e5",
  2.5: "#b91c1c",
  1.25: "#a3a3a3",
};
const FALLBACK_COLORS = ["#2563eb", "#eab308", "#16a34a", "#dc2626", "#e5e5e5", "#a855f7", "#a3a3a3"];

/** Colour for a plate, based on its weight (kg) or its rank among your plates. */
export function plateColor(weight, unit, availablePlates) {
  if (unit === "kg" && KG_COLORS[weight]) return KG_COLORS[weight];
  const rank = sortPlates(availablePlates).indexOf(weight);
  return FALLBACK_COLORS[(rank >= 0 ? rank : 0) % FALLBACK_COLORS.length];
}

/** Light plates get dark text, dark plates get white text. */
export function textColorFor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#111" : "#fff";
}
