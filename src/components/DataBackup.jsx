import { plural } from "../utils/format";
import { useEffect, useRef, useState } from "react";
import { applyImport, exportCSV, prepareImport } from "../db/backup";
import { saveTextFile } from "../utils/saveFile";
import { todayKey } from "../utils/dates";


/** Export everything to one CSV file, or import one. */
export default function DataBackup() {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [plan, setPlan] = useState(null); // an import waiting for "Import"
  const summaryRef = useRef(null);

  // Show the summary: it appears below the buttons, often off screen.
  useEffect(() => {
    if (plan) summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [plan]);

  async function doExport() {
    setBusy(true); setMessage(""); setError(""); setPlan(null);
    try {
      const { text, counts } = await exportCSV();
      const saved = await saveTextFile(`gym-tracker-${todayKey()}.csv`, text);
      if (saved) {
        setMessage(`Exported ${plural(counts.workouts, "workout")} (${plural(counts.sets, "set")}), ` +
          `${plural(counts.days, "body day")} and ${plural(counts.exercises, "exercise")}.`);
      }
    } catch (e) {
      setError(`Export failed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function chooseFile(event) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be picked again
    if (!file) return;
    setBusy(true); setMessage(""); setError(""); setPlan(null);
    try {
      setPlan(await prepareImport(await file.text()));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function doImport() {
    setBusy(true);
    try {
      await applyImport(plan);
      setMessage("Import done ✓");
      setPlan(null);
    } catch (e) {
      setError(`Import failed, nothing was changed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  const s = plan?.summary;
  const nothingToDo = s && s.workouts === 0 && s.newDays === 0 && s.updatedDays === 0 && s.newExercises === 0;

  return (
    <div>
      <p className="muted small">
        One CSV file with your workouts, exercises, body weight and calories. You can open it in
        Excel or Google Sheets. Photos, saved workouts and settings are not included.
      </p>
      <div className="row data-buttons">
        <button type="button" className="btn" disabled={busy} onClick={doExport}>Export CSV</button>
        <button type="button" className="btn" disabled={busy} onClick={() => fileRef.current.click()}>Import CSV</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv,text/comma-separated-values,text/plain"
          hidden onChange={chooseFile} />
      </div>

      {plan && (
        <div className="card import-summary" ref={summaryRef}>
          <strong>{nothingToDo ? "Nothing new in this file" : "This will add:"}</strong>
          <ul>
            {s.workouts > 0 && <li>{plural(s.workouts, "workout")} ({plural(s.sets, "set")})</li>}
            {s.newExercises > 0 && <li>{plural(s.newExercises, "new exercise")}</li>}
            {s.newDays > 0 && <li>{plural(s.newDays, "new body day")}</li>}
            {s.updatedDays > 0 && <li>{plural(s.updatedDays, "body day")} updated (the file's values win)</li>}
            {s.duplicateWorkouts > 0 && <li className="muted">{plural(s.duplicateWorkouts, "workout")} already in the app: skipped</li>}
            {s.skippedRows > 0 && <li className="muted">{plural(s.skippedRows, "row")} could not be read: skipped</li>}
          </ul>
          <div className="row">
            <button type="button" className="btn" disabled={busy} onClick={() => setPlan(null)}>Cancel</button>
            {!nothingToDo && (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={doImport}>Import</button>
            )}
          </div>
        </div>
      )}

      {message && <p className="success small">{message}</p>}
      {error && <p className="error small">{error}</p>}
    </div>
  );
}
