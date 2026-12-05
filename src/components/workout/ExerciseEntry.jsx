import ExerciseImage from "../ExerciseImage";
import { formatWeight } from "../../utils/barbell";
import { isSetComplete } from "../../db/workouts";
import { formatWeightDetail } from "../../utils/format";

// One exercise inside a workout, with its sets. A set is completed once reps are filled in.
export default function ExerciseEntry({
  entry, image, unit, onChangeSet, onEditWeight, onAddSet, onRemoveSet, onRemove, onMoveUp, onMoveDown,
}) {
  function handleRemove() {
    const hasCompleted = entry.sets.some(isSetComplete);
    if (!hasCompleted || window.confirm(`Remove ${entry.exerciseName} and its sets from this workout?`)) onRemove();
  }

  return (
    <article className="entry">
      <header className="entry-header">
        <ExerciseImage blob={image} name={entry.exerciseName} className="thumb thumb-small" />
        <div className="entry-title">
          <h2>{entry.exerciseName}</h2>
          {entry.previous && <span className="muted small">Last time: {entry.previous}</span>}
        </div>
        <div className="move-buttons">
          <button type="button" className="icon-btn icon-btn-small" aria-label="Move up"
            onClick={onMoveUp} disabled={!onMoveUp}>↑</button>
          <button type="button" className="icon-btn icon-btn-small" aria-label="Move down"
            onClick={onMoveDown} disabled={!onMoveDown}>↓</button>
        </div>
      </header>

      <div className="set-grid set-grid-head">
        <span>Set</span>
        <span>Weight</span>
        <span>Reps</span>
        <span />
      </div>

      {entry.sets.map((set, i) => (
        <div key={set.id} className={`set-grid set-row ${isSetComplete(set) ? "set-done" : ""}`}>
          <span className="set-number">{i + 1}</span>

          <button type="button" className="weight-btn" onClick={() => onEditWeight(set.id)}>
            {set.weight != null ? (
              <>
                <strong>{formatWeight(set.weight)}</strong> {unit}
                {formatWeightDetail(set, entry.exerciseType) && (
                  <span className="weight-detail">{formatWeightDetail(set, entry.exerciseType)}</span>
                )}
              </>
            ) : (
              <span className="muted">{entry.exerciseType === "bodyweight" ? "Bodyweight" : "Set weight"}</span>
            )}
          </button>

          <input
            className="input reps-input"
            inputMode="numeric"
            placeholder={set.targetReps ? String(set.targetReps) : "0"}
            aria-label={`Reps for set ${i + 1}`}
            value={set.reps}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 3);
              onChangeSet(set.id, { reps: digits === "" ? "" : Number(digits) });
            }}
          />

          <button type="button" className="icon-btn small-x" aria-label={`Delete set ${i + 1}`}
            onClick={() => onRemoveSet(set.id)}>
            ×
          </button>
        </div>
      ))}

      <div className="entry-footer">
        <button type="button" className="btn btn-small" onClick={onAddSet}>+ Add set</button>
        <button type="button" className="btn btn-small btn-danger" onClick={handleRemove}>Remove exercise</button>
      </div>
    </article>
  );
}
