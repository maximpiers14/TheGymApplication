import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import Sheet from "../Sheet";
import ExerciseImage from "../ExerciseImage";
import ExerciseFilters, { EMPTY_FILTERS, filterExercises } from "../ExerciseFilters";
import { getAllExercises, typeLabel } from "../../db/exercises";
import { musclesText } from "../../db/muscles";

export default function ExercisePicker({ onPick, onClose }) {
  const exercises = useLiveQuery(getAllExercises, []);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const filtered = filterExercises(exercises ?? [], filters);

  return (
    <Sheet title="Add exercise" onClose={onClose}>
      {exercises?.length === 0 ? (
        <div className="empty">
          <p>You haven’t created any exercises yet.</p>
          <Link to="/exercises/new" className="btn btn-primary">Create an exercise</Link>
        </div>
      ) : (
        <>
          <ExerciseFilters filters={filters} onChange={setFilters} />
          <ul className="card-list">
            {filtered.map((ex) => (
              <li key={ex.id}>
                <button type="button" className="card card-button" onClick={() => onPick(ex)}>
                  <ExerciseImage blob={ex.image} name={ex.name} className="thumb" />
                  <div className="card-text">
                    <span className="card-title">{ex.name}</span>
                    <span className="badge">{typeLabel(ex.type)}</span>
                    {ex.muscles?.length > 0 && <span className="muted small muscle-line">{musclesText(ex.muscles)}</span>}
                  </div>
                  <span className="add-icon" aria-hidden="true">+</span>
                </button>
              </li>
            ))}
          </ul>
          {exercises && filtered.length === 0 && <p className="muted">No exercises match these filters.</p>}
        </>
      )}
    </Sheet>
  );
}
