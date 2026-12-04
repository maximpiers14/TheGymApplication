import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { getAllExercises, typeLabel } from "../db/exercises";
import ExerciseImage from "../components/ExerciseImage";

export default function ExerciseList() {
  // useLiveQuery re-runs automatically whenever the exercises table changes.
  const exercises = useLiveQuery(getAllExercises, []);
  const [search, setSearch] = useState("");

  if (exercises === undefined) return null; // still loading

  const query = search.trim().toLowerCase();
  const filtered = query
    ? exercises.filter((e) => e.name.toLowerCase().includes(query))
    : exercises;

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
          <input
            className="input search"
            type="search"
            placeholder="Search exercises…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {filtered.length === 0 && <p className="muted">No exercises match “{search}”.</p>}

          <ul className="card-list">
            {filtered.map((ex) => (
              <li key={ex.id}>
                <Link to={`/exercises/${ex.id}`} className="card">
                  <ExerciseImage blob={ex.image} name={ex.name} className="thumb" />
                  <div className="card-text">
                    <span className="card-title">{ex.name}</span>
                    <span className="badge">{typeLabel(ex.type)}</span>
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
