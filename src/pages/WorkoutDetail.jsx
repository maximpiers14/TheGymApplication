import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { deleteWorkout, getWorkout, isSetComplete, workoutStats } from "../db/workouts";
import { formatWeight } from "../utils/barbell";
import { formatDate, formatWeightDetail } from "../utils/format";
import StatTile from "../components/StatTile";
import { saveTemplate, templateFromWorkout } from "../db/templates";
import { BackLink, useGoBack } from "../ui/navigation";
import { confirmDialog, promptDialog } from "../ui/dialog";

export default function WorkoutDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const goBack = useGoBack();
  const workout = useLiveQuery(() => getWorkout(id), [id]);

  if (workout === undefined) return null;
  if (workout === null || workout.status !== "finished") {
    return (
      <section>
        <BackLink to="/history">‹ Back</BackLink>
        <p className="muted">This workout doesn’t exist anymore.</p>
      </section>
    );
  }

  const stats = workoutStats(workout);

  async function handleSaveAsTemplate() {
    const name = await promptDialog({
      title: "Save as saved workout",
      message: "Start it later with one tap, with the same exercises and number of sets.",
      initial: workout.name || "", placeholder: "e.g. Push day", maxLength: 40, confirmLabel: "Next",
    });
    if (!name) return;
    const templateId = await saveTemplate(templateFromWorkout(workout, name));
    navigate(`/templates/${templateId}/edit`);
  }

  async function handleDelete() {
    const ok = await confirmDialog({
      title: "Delete this workout?", message: "This can’t be undone.", confirmLabel: "Delete", danger: true,
    });
    if (!ok) return;
    await deleteWorkout(id);
    goBack("/history");
  }

  return (
    <section>
      <BackLink to="/history">‹ Back</BackLink>
      {workout.name && <span className="badge">{workout.name}</span>}
      <div className="title-row">
        <h1>{formatDate(workout.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h1>
        <Link to={`/history/${id}/edit`} className="btn btn-small">Edit</Link>
      </div>

      <div className="stats stats-3 stats-card">
        <StatTile label="Exercises" value={stats.exercises} />
        <StatTile label="Sets" value={stats.sets} />
        <StatTile label={`Volume (${workout.unit})`} value={stats.volume.toLocaleString()} />
      </div>

      {workout.entries.map((entry) => {
        const sets = entry.sets.filter(isSetComplete);
        return (
          <article key={entry.id} className="entry">
            <header className="entry-header">
              <div className="entry-title">
                <h2>
                  <Link to={`/exercises/${entry.exerciseId}`} className="plain-link">{entry.exerciseName}</Link>
                </h2>
              </div>
            </header>
            <table className="sets-table">
              <thead>
                <tr><th>Set</th><th>Weight</th><th>Reps</th></tr>
              </thead>
              <tbody>
                {sets.map((s, i) => (
                  <tr key={s.id}>
                    <td className="muted">{i + 1}</td>
                    <td>
                      {s.weight != null ? `${formatWeight(s.weight)} ${workout.unit}` : "Bodyweight"}
                      {s.plates && (
                        <span className="weight-detail">
                          {" "}· {entry.exerciseType === "barbell" ? "bar" : "start"} {formatWeight(s.barWeight)}
                          {s.plates.length > 0 &&
                            ` + ${s.plates.map(formatWeight).join(", ")}${s.sides === 1 ? "" : " per side"}`}
                        </span>
                      )}
                      {(s.cable || entry.exerciseType === "dumbbell") && formatWeightDetail(s, entry.exerciseType) && (
                        <span className="weight-detail"> · {formatWeightDetail(s, entry.exerciseType)}</span>
                      )}
                    </td>
                    <td>{s.reps || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        );
      })}

      <button type="button" className="btn btn-block save-template" onClick={handleSaveAsTemplate}>
        Save as saved workout
      </button>
      <div className="actions">
        <button type="button" className="btn btn-danger" onClick={handleDelete}>Delete workout</button>
      </div>
    </section>
  );
}
