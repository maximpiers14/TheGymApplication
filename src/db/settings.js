import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import { UNIT_DEFAULTS } from "../utils/barbell";
import { DEFAULT_PULLEY_DIFFERENCE } from "../utils/cable";

const KEY = "app";

/** Rep range for progressive overload (can be turned off), and the cable station difference. */
export const REP_DEFAULTS = { repRangeOn: true, repMin: 8, repMax: 12, pulleyDifference: DEFAULT_PULLEY_DIFFERENCE };

export function defaultSettings(unit = "kg") {
  const d = UNIT_DEFAULTS[unit];
  return {
    unit, defaultBar: d.defaultBar, bars: [...d.bars], plates: [...d.plates],
    dumbbellStep: d.dumbbellStep, dumbbellMax: d.dumbbellMax,
    cableAddOns: [...d.cableAddOns],
  };
}

export async function getSettings() {
  const saved = await db.settings.get(KEY);
  // Rep range defaults are kept apart from defaultSettings(), so that switching
  // kg/lb or resetting your plates does not reset your rep range.
  const settings = { ...REP_DEFAULTS, ...defaultSettings(saved?.unit ?? "kg"), ...saved };
  // Until you set your own rep range, the standard one is used (it changed from 5–8 to 8–12).
  if (!settings.repRangeCustom) {
    settings.repMin = REP_DEFAULTS.repMin;
    settings.repMax = REP_DEFAULTS.repMax;
  }
  // The first version had other standard extra plates: switch to the new standard set
  // (only if you never changed the list yourself).
  const sorted = [...(settings.cableAddOns ?? [])].sort((a, b) => a - b);
  if (settings.unit === "kg" && JSON.stringify(sorted) === JSON.stringify([0.5, 1, 1.25, 2.5])) {
    settings.cableAddOns = [...UNIT_DEFAULTS.kg.cableAddOns];
  }
  return settings;
}

export async function saveSettings(changes) {
  const current = await getSettings();
  return db.settings.put({ ...current, ...changes, key: KEY });
}

/** React hook: the current settings, updated live. undefined while loading. */
export function useSettings() {
  return useLiveQuery(getSettings, []);
}
