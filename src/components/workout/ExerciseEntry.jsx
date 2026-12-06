import ExerciseImage from "../ExerciseImage";
import { formatRange } from "../../utils/repRange";
import { stationLabel } from "../../utils/cable";
import { formatWeight } from "../../utils/barbell";
import { isSetComplete } from "../../db/workouts";
import { formatWeightDetail } from "../../utils/format";

// One exercise inside a workout, with its sets. A set is completed once reps are filled in.
// coach: what earlier sessions say (range, best set, advice for today), see exerciseCoach().
export default function ExerciseEntry({
  entry, image, unit, coach, onChangeSet, onEditWeight, onAddSet, onRemoveSet, onRemove, onMoveUp, onMoveDown,
  onShowInfo,
}) {
  const range = coach?.range ?? null;
  const best = coach?.best ?? null;
  return (
    <article className="entry">
      <header className="entry-header">
        {/* Tap the picture or name to see the explanation, without leaving the workout. */}
        <button type="button" className="entry-info-btn" onClick={onShowInfo}
          aria-label={`${entry.exerciseName}: show explanation`}>
        <ExerciseImage blob={image} name={entry.exerciseName} className="thumb thumb-small" />
        <div className="entry-title">
          <h2>{entry.exerciseName} <span className="info-hint" aria-hidden="true">ⓘ</span></h2>
          {range ? (
            <span className="muted small">
              {best ? <>Best: <strong className="best-set">{formatBest(best, unit)}</strong></> : "No best set yet"}
              {" · "}Goal {formatRange(range)} reps
              {coach?.base && <> · base {stationLabel(coach.base)}</>}
            </span>
          ) : (
            entry.previous && <span className="muted small">Last time: {entry.previous}</span>
          )}
        </div>
        </button>
        <div className="move-buttons">
          <button type="button" className="icon-btn icon-btn-small" aria-label="Move up"
            onClick={onMoveUp} disabled={!onMoveUp}>↑</button>
          <button type="button" className="icon-btn icon-btn-small" aria-label="Move down"
            onClick={onMoveDown} disabled={!onMoveDown}>↓</button>
        </div>
      </header>

      {/* Advice for today, from last time (not per set: later sets have fewer reps when you train to failure). */}
      {coach?.advice && (
        <p className={`advice advice-${coach.advice.direction}`} role="note">{coach.advice.text}</p>
      )}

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
                <span className="weight-value"><strong>{formatWeight(set.weight)}</strong> {unit}</span>
                {formatWeightDetail(set, entry.exerciseType) && (
                  <span className="weight-detail">
                    {formatWeightDetail(set, entry.exerciseType)}
                    {offBase(set, coach) && <span className="off-base"> · not base</span>}
                  </span>
                )}
              </>
            ) : (
              <span className="muted">{entry.exerciseType === "bodyweight" ? "Bodyweight" : "Set weight"}</span>
            )}
          </button>

          <input
            className="input reps-input"
            inputMode="numeric"
            placeholder={range ? formatRange(range) : set.targetReps ? String(set.targetReps) : "0"}
            aria-label={`Reps for set ${i + 1}`}
            value={set.reps}
            enterKeyHint="next"
            onKeyDown={(e) => e.key === "Enter" && focusNextReps(e.currentTarget)}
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
        <button type="button" className="btn btn-small btn-danger" onClick={onRemove}>Remove exercise</button>
      </div>
    </article>
  );
}

/** A cable set on another station than the exercise's base station? */
const offBase = (set, coach) => !!coach?.base && !!set.cable?.pulleys && set.cable.pulleys !== coach.base;

/** "100 kg × 8", or "× 12" without weight */
export function formatBest(best, unit) {
  return best.weight ? `${formatWeight(best.weight)} ${unit} × ${best.reps}` : `× ${best.reps}`;
}

/** Enter in a reps box → jump to the next set's reps box (or close the keyboard on the last one). */
function focusNextReps(input) {
  const boxes = [...document.querySelectorAll(".reps-input")];
  const next = boxes[boxes.indexOf(input) + 1];
  if (next) next.focus();
  else input.blur();
}
