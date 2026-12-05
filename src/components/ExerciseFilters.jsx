import { EXERCISE_TYPES } from "../db/exercises";
import { MUSCLE_GROUPS, groupsOf } from "../db/muscles";

export const EMPTY_FILTERS = { query: "", group: null, muscle: null, type: "" };

/** Applies search text, muscle group / muscle and equipment type. */
export function filterExercises(exercises, { query, group, muscle, type }) {
  const q = query.trim().toLowerCase();
  return exercises.filter((ex) => {
    const muscles = ex.muscles ?? [];
    if (q && !ex.name.toLowerCase().includes(q)) return false;
    if (type && ex.type !== type) return false;
    if (muscle && !muscles.includes(muscle)) return false;
    if (group && !groupsOf(muscles).includes(group)) return false;
    return true;
  });
}

export const hasFilters = (f) => !!(f.query.trim() || f.group || f.muscle || f.type);

// Search box, equipment dropdown, muscle group chips and (once a group is chosen) muscle chips.
export default function ExerciseFilters({ filters, onChange }) {
  const set = (changes) => onChange({ ...filters, ...changes });
  const group = MUSCLE_GROUPS.find((g) => g.id === filters.group);

  return (
    <div className="filters">
      <div className="filter-row">
        <input className="input" type="search" placeholder="Search exercises…" value={filters.query}
          onChange={(e) => set({ query: e.target.value })} />
        <select className="input type-select" value={filters.type} aria-label="Equipment"
          onChange={(e) => set({ type: e.target.value })}>
          <option value="">All equipment</option>
          {EXERCISE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      <div className="chip-scroller" role="group" aria-label="Muscle group">
        <button type="button" className={`chip ${!filters.group ? "chip-active" : ""}`}
          onClick={() => set({ group: null, muscle: null })}>
          All muscles
        </button>
        {MUSCLE_GROUPS.map((g) => (
          <button key={g.id} type="button" className={`chip ${filters.group === g.id ? "chip-active" : ""}`}
            onClick={() => set({ group: filters.group === g.id ? null : g.id, muscle: null })}>
            {g.label}
          </button>
        ))}
      </div>

      {group && (
        <div className="chip-scroller sub-chips" role="group" aria-label={`${group.label} muscles`}>
          <button type="button" className={`chip chip-small ${!filters.muscle ? "chip-active" : ""}`}
            onClick={() => set({ muscle: null })}>
            All {group.label.toLowerCase()}
          </button>
          {group.muscles.map((m) => (
            <button key={m.id} type="button" className={`chip chip-small ${filters.muscle === m.id ? "chip-active" : ""}`}
              onClick={() => set({ muscle: filters.muscle === m.id ? null : m.id })}>
              {m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
