import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import { addDays, fromKey } from "../utils/dates";

/*
  A daily entry: { date: "2026-12-04", weight: 80.4 | null, calories: 2300 | null, unit: "kg" | "lb" }
*/

export async function getDay(date) {
  return (await db.daily.get(date)) ?? null;
}

/** Saves a day. If both values are empty, the day is removed. */
export async function saveDay({ date, weight, calories, unit }) {
  if (weight == null && calories == null) return db.daily.delete(date);
  return db.daily.put({ date, weight, calories, unit });
}

export function deleteDay(date) {
  return db.daily.delete(date);
}

/** All days, oldest first (the "date" key sorts correctly as text). */
export function getAllDays() {
  return db.daily.orderBy("date").toArray();
}

export function useAllDays() {
  return useLiveQuery(getAllDays, []);
}

/**
 * 7-day average weight for every weigh-in: the average of all weigh-ins in the
 * 7 days up to and including that day. Smooths out daily water-weight swings.
 */
export function weightTrend(days) {
  const weighIns = days.filter((d) => d.weight != null);
  return weighIns.map((day, i) => {
    const from = addDays(day.date, -6);
    let sum = 0;
    let n = 0;
    for (let j = i; j >= 0 && weighIns[j].date >= from; j--) {
      sum += weighIns[j].weight;
      n += 1;
    }
    return { date: fromKey(day.date), key: day.date, value: day.weight, average: Math.round((sum / n) * 10) / 10 };
  });
}
