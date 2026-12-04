import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import Sheet from "../Sheet";
import ExerciseImage from "../ExerciseImage";
import { getAllExercises, typeLabel } from "../../db/exercises";

export default function ExercisePicker({ onPick, onClose }) {
  const exercises = useLiveQuery(getAllExercises, []);
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const filtered = (exercises ?? []).filter((e) => e.name.toLowerCase().includes(query));

  return (
    <Sheet title="Add exercise" onClose={onClose}>
      {exercises?.length === 0 ? (
        <div className="empty">
          <p>You haven’t created any exercises yet.</p>
          <Link to="/exercises/new" className="btn btn-primary">Create an exercise</Link>
        </div>
      ) : (
        <>
          <input className="input search" type="search" placeholder="Search exercises…" value={search}
            onChange={(e) => setSearch(e.target.value)} />
          <ul className="card-list">
            {filtered.map((ex) => (
              <li key={ex.id}>
                <button type="button" className="card card-button" onClick={() => onPick(ex)}>
                  <ExerciseImage blob={ex.image} name={ex.name} className="thumb" />
                  <div className="card-text">
                    <span className="card-title">{ex.name}</span>
                    <span className="badge">{typeLabel(ex.type)}</span>
                  </div>
                  <span className="add-icon" aria-hidden="true">+</span>
                </button>
              </li>
            ))}
          </ul>
          {exercises && filtered.length === 0 && <p className="muted">No exercises match “{search}”.</p>}
        </>
      )}
    </Sheet>
  );
}
