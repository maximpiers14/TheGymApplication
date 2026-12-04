import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import { UNIT_DEFAULTS } from "../utils/barbell";

const KEY = "app";

export function defaultSettings(unit = "kg") {
  const d = UNIT_DEFAULTS[unit];
  return { unit, defaultBar: d.defaultBar, bars: [...d.bars], plates: [...d.plates] };
}

export async function getSettings() {
  const saved = await db.settings.get(KEY);
  return { ...defaultSettings(saved?.unit ?? "kg"), ...saved };
}

export async function saveSettings(changes) {
  const current = await getSettings();
  return db.settings.put({ ...current, ...changes, key: KEY });
}

/** React hook: the current settings, updated live. undefined while loading. */
export function useSettings() {
  return useLiveQuery(getSettings, []);
}
