import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { getAllExercises, typeLabel } from "../db/exercises";
import { musclesText } from "../db/muscles";
import ExerciseImage from "../components/ExerciseImage";
import { useRemembered } from "../ui/navigation";
import ExerciseFilters, { EMPTY_FILTERS, filterExercises, hasFilters } from "../components/ExerciseFilters";

export default function ExerciseList() {
  // useLiveQuery re-runs automatically whenever the exercises table changes.
  const exercises = useLiveQuery(getAllExercises, []);
  // Remembered while the app is open, so they're still there when you come back.
  const [filters, setFilters] = useRemembered("exercise-filters", EMPTY_FILTERS);

  if (exercises === undefined) return null; // still loading

  const filtered = filterExercises(exercises, filters);

  return (
    <section>
      <header className="page-header">
        <h1>Exercises</h1>
        <Link to="/exercises/new" className="btn btn-primary">+ Add</Link>
      </header>

      {exercises.length === 0 ? (
        <div className="empty">
          <p>No exercises yet.</p>
          <Link to="/exercises/new" className="btn btn-primary">Add your first exercise</Link>
        </div>
      ) : (
        <>
          <ExerciseFilters filters={filters} onChange={setFilters} />

          {hasFilters(filters) && (
            <p className="muted small filter-count">
              {filtered.length} of {exercises.length} exercises{" "}
              <button type="button" className="link-btn" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</button>
            </p>
          )}
          {filtered.length === 0 && <p className="muted">No exercises match these filters.</p>}

          <ul className="card-list">
            {filtered.map((ex) => (
              <li key={ex.id}>
                <Link to={`/exercises/${ex.id}`} className="card">
                  <ExerciseImage blob={ex.image} name={ex.name} className="thumb" />
                  <div className="card-text">
                    <span className="card-title">{ex.name}</span>
                    <span className="badge">{typeLabel(ex.type)}</span>
                    {ex.muscles?.length > 0 && <span className="muted small muscle-line">{musclesText(ex.muscles)}</span>}
                  </div>
                  <span className="chevron" aria-hidden="true">›</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
