import { MUSCLE_GROUPS } from "../db/muscles";

// Choose the muscles an exercise trains (as many as you like), grouped by category.
export default function MusclePicker({ value, onChange }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((m) => m !== id) : [...value, id]);

  return (
    <div className="muscle-picker">
      {MUSCLE_GROUPS.map((g) => {
        const count = g.muscles.filter((m) => value.includes(m.id)).length;
        return (
          <div key={g.id} className="muscle-group">
            <span className="muscle-group-label">
              {g.label}
              {count > 0 && <span className="count">{count}</span>}
            </span>
            <div className="chips">
              {g.muscles.map((m) => (
                <button key={m.id} type="button" aria-pressed={value.includes(m.id)}
                  className={`chip chip-small ${value.includes(m.id) ? "chip-active" : ""}`}
                  onClick={() => toggle(m.id)}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
