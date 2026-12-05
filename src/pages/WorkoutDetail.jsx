import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { deleteWorkout, getWorkout, isSetComplete, workoutStats } from "../db/workouts";
import { formatWeight } from "../utils/barbell";
import { formatDate, formatWeightDetail } from "../utils/format";
import StatTile from "../components/StatTile";
import { saveTemplate, templateFromWorkout } from "../db/templates";

export default function WorkoutDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const workout = useLiveQuery(() => getWorkout(id), [id]);

  if (workout === undefined) return null;
  if (workout === null || workout.status !== "finished") {
    return (
      <section>
        <Link to="/history" className="back">‹ History</Link>
        <p className="muted">This workout doesn’t exist anymore.</p>
      </section>
    );
  }

  const stats = workoutStats(workout);

  async function handleSaveAsTemplate() {
    const name = window.prompt("Name for this saved workout:", workout.name || "");
    if (!name?.trim()) return;
    const templateId = await saveTemplate(templateFromWorkout(workout, name));
    navigate(`/templates/${templateId}/edit`);
  }

  async function handleDelete() {
    if (!window.confirm("Delete this workout? This can’t be undone.")) return;
    await deleteWorkout(id);
    navigate("/history", { replace: true });
  }

  return (
    <section>
      <Link to="/history" className="back">‹ History</Link>
      {workout.name && <span className="badge">{workout.name}</span>}
      <h1>{formatDate(workout.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h1>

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
        <Link to={`/history/${id}/edit`} className="btn">Edit</Link>
        <button type="button" className="btn btn-danger" onClick={handleDelete}>Delete</button>
      </div>
    </section>
  );
}
