import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import { UNIT_DEFAULTS } from "../utils/barbell";

const KEY = "app";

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
  const settings = { ...defaultSettings(saved?.unit ?? "kg"), ...saved };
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
