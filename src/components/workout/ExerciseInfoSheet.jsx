import Sheet from "../Sheet";
import ExerciseImage from "../ExerciseImage";
import { typeLabel } from "../../db/exercises";
import { musclesText } from "../../db/muscles";
import { formatRange } from "../../utils/repRange";
import { formatBest } from "./ExerciseEntry";
import { stationLabel } from "../../utils/cable";

/** The picture and explanation of an exercise, shown during a workout. */
export default function ExerciseInfoSheet({ exercise, name, coach, unit, onClose }) {
  const range = coach?.range;
  const best = coach?.best;
  return (
    <Sheet title={exercise?.name ?? name ?? "Exercise"} onClose={onClose}>
      <div className="info-sheet">
        {!exercise ? (
          <p className="muted">This exercise was deleted.</p>
        ) : (
          <>
            <ExerciseImage blob={exercise.image} name={exercise.name} className="hero" />
            <span className="badge">{typeLabel(exercise.type)}</span>
            {range && <span className="badge">{formatRange(range)} reps</span>}
            {coach?.base && <span className="badge">Base: {stationLabel(coach.base)}</span>}
            {exercise.muscles?.length > 0 && <p className="muted small muscle-line">{musclesText(exercise.muscles)}</p>}
            {best && <p className="small" style={{ marginTop: 8 }}>Best set: <strong>{formatBest(best, unit)}</strong></p>}
            {coach?.advice && <p className={`advice advice-${coach.advice.direction}`}>{coach.advice.text}</p>}
            <h2 className="section-title">How to do it</h2>
            {exercise.description
              ? <p className="description">{exercise.description}</p>
              : <p className="muted">No explanation added.</p>}
          </>
        )}
      </div>
    </Sheet>
  );
}
