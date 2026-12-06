import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { getFinishedWorkouts, workoutStats } from "../db/workouts";
import { formatDate, plural } from "../utils/format";

export default function History() {
  const workouts = useLiveQuery(getFinishedWorkouts, []);
  if (workouts === undefined) return null;

  if (workouts.length === 0) {
    return (
      <section>
        <h1>History</h1>
        <div className="empty">
          <p>No finished workouts yet.</p>
          <Link to="/workout" className="btn btn-primary">Start a workout</Link>
        </div>
      </section>
    );
  }

  // Group by month: "December 2026" → [workouts]
  const groups = [];
  for (const w of workouts) {
    const month = formatDate(w.date, { month: "long", year: "numeric" });
    if (groups[groups.length - 1]?.month !== month) groups.push({ month, workouts: [] });
    groups[groups.length - 1].workouts.push(w);
  }

  return (
    <section>
      <h1>History</h1>
      <p className="muted small">{workouts.length} workout{workouts.length === 1 ? "" : "s"}</p>

      {groups.map((group) => (
        <div key={group.month}>
          <h2 className="section-title">{group.month}</h2>
          <ul className="card-list">
            {group.workouts.map((w) => {
              const stats = workoutStats(w);
              return (
                <li key={w.id}>
                  <Link to={`/history/${w.id}`} className="card history-card">
                    <div className="date-block" aria-hidden="true">
                      <span className="date-day">{new Date(w.date).getDate()}</span>
                      <span className="date-weekday">{formatDate(w.date, { weekday: "short" })}</span>
                    </div>
                    <div className="card-text">
                      <span className="card-title">
                        {w.name || w.entries.map((e) => e.exerciseName).join(", ") || "Empty workout"}
                      </span>
                      <span className="muted small">
                        {plural(stats.exercises, "exercise")} · {plural(stats.sets, "set")} · {stats.volume.toLocaleString()} {w.unit}
                      </span>
                    </div>
                    <span className="chevron" aria-hidden="true">›</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

