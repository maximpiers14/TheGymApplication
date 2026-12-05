// Muscle groups (categories) with the muscles in them (subcategories).
// An exercise stores the muscle ids it trains, e.g. muscles: ["quads", "glutes"].

export const MUSCLE_GROUPS = [
  {
    id: "chest", label: "Chest",
    muscles: [
      { id: "upper-chest", label: "Upper chest" },
      { id: "mid-chest", label: "Mid chest" },
      { id: "lower-chest", label: "Lower chest" },
    ],
  },
  {
    id: "back", label: "Back",
    muscles: [
      { id: "lats", label: "Lats" },
      { id: "upper-back", label: "Upper back" },
      { id: "traps", label: "Traps" },
      { id: "lower-back", label: "Lower back" },
    ],
  },
  {
    id: "shoulders", label: "Shoulders",
    muscles: [
      { id: "front-delts", label: "Front delts" },
      { id: "side-delts", label: "Side delts" },
      { id: "rear-delts", label: "Rear delts" },
    ],
  },
  {
    id: "arms", label: "Arms",
    muscles: [
      { id: "biceps", label: "Biceps" },
      { id: "triceps", label: "Triceps" },
      { id: "forearms", label: "Forearms" },
    ],
  },
  {
    id: "legs", label: "Legs",
    muscles: [
      { id: "quads", label: "Quads" },
      { id: "hamstrings", label: "Hamstrings" },
      { id: "glutes", label: "Glutes" },
      { id: "calves", label: "Calves" },
      { id: "adductors", label: "Adductors" },
      { id: "abductors", label: "Abductors" },
    ],
  },
  {
    id: "core", label: "Core",
    muscles: [
      { id: "abs", label: "Abs" },
      { id: "obliques", label: "Obliques" },
    ],
  },
];

const MUSCLES = new Map(
  MUSCLE_GROUPS.flatMap((g) => g.muscles.map((m) => [m.id, { ...m, group: g.id }]))
);

export const muscleLabel = (id) => MUSCLES.get(id)?.label ?? id;
export const groupOfMuscle = (id) => MUSCLES.get(id)?.group ?? null;
export const groupLabel = (id) => MUSCLE_GROUPS.find((g) => g.id === id)?.label ?? id;

/** The groups an exercise belongs to, from its muscles: ["legs"] */
export function groupsOf(muscles = []) {
  return [...new Set(muscles.map(groupOfMuscle).filter(Boolean))];
}

/** Short text for a card: "Quads · Glutes" */
export function musclesText(muscles = []) {
  return muscles.map(muscleLabel).join(" · ");
}
