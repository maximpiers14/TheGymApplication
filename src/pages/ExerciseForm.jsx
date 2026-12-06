import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { addExercise, EXERCISE_TYPES, getExercise, updateExercise } from "../db/exercises";
import { compressImage } from "../utils/image";
import ExerciseImage from "../components/ExerciseImage";
import MusclePicker from "../components/MusclePicker";
import { useSettings } from "../db/settings";
import { formatRange, parseRange } from "../utils/repRange";
import { DEFAULT_PULLEYS, PULLEY_OPTIONS, baseStationFor, stationLabel } from "../utils/cable";
import { getExerciseHistory } from "../db/workouts";
import { BackLink, setPendingAdd, useGoBack, useLeaveGuard } from "../ui/navigation";

// Used for both "Add exercise" (/exercises/new) and "Edit exercise" (/exercises/:id/edit).
export default function ExerciseForm() {
  const params = useParams();
  const isEdit = params.id !== undefined;
  const id = Number(params.id);
  const navigate = useNavigate();
  const goBack = useGoBack();
  const addToWorkout = useLocation().state?.addToWorkout === true; // opened from a workout
  const fileInput = useRef(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("barbell");
  const [image, setImage] = useState(null);
  const [muscles, setMuscles] = useState([]);
  // Own rep range for this exercise, or the default from Settings.
  const settings = useSettings();
  const [customRange, setCustomRange] = useState(false);
  const [repMin, setRepMin] = useState("");
  const [repMax, setRepMax] = useState("");
  // Cables: the station (2 or 4 pulleys) that counts for your best and the advice.
  const [basePulleys, setBasePulleys] = useState(DEFAULT_PULLEYS);
  const [loading, setLoading] = useState(isEdit);
  const [processingImage, setProcessingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [initial, setInitial] = useState(isEdit ? null : snapshot("", "", "barbell", null, [], false, "", "", DEFAULT_PULLEYS));

  // When editing, load the existing exercise into the form.
  useEffect(() => {
    if (!isEdit) return;
    Promise.all([getExercise(id), getExerciseHistory(id)]).then(([ex, history]) => {
      if (!ex) {
        navigate("/exercises", { replace: true });
        return;
      }
      setName(ex.name);
      setDescription(ex.description ?? "");
      setType(ex.type ?? "other");
      setImage(ex.image ?? null);
      setMuscles(ex.muscles ?? []);
      if (ex.repRange) {
        setCustomRange(true);
        setRepMin(String(ex.repRange.min));
        setRepMax(String(ex.repRange.max));
      }
      // Not chosen yet: the station you use most.
      const base = baseStationFor({ ...ex, type: "cable" }, history);
      setBasePulleys(base);
      setInitial(snapshot(ex.name, ex.description ?? "", ex.type ?? "other", ex.image ?? null, ex.muscles ?? [],
        !!ex.repRange, ex.repRange ? String(ex.repRange.min) : "", ex.repRange ? String(ex.repRange.max) : "", base));
      setLoading(false);
    });
  }, [isEdit, id, navigate]);

  // Unsaved changes? Then leaving asks "Discard changes?" first.
  const current = snapshot(name, description, type, image, muscles, customRange, repMin, repMax, basePulleys);
  const dirty = initial != null && !saving && !sameSnapshot(current, initial);
  useLeaveGuard(dirty);

  async function handleImageChange(event) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allows choosing the same file again later
    if (!file) return;
    setError("");
    setProcessingImage(true);
    try {
      setImage(await compressImage(file));
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingImage(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Please give the exercise a name.");
      return;
    }
    let repRange = null;
    if (customRange) {
      const parsed = parseRange(repMin, repMax);
      if (parsed.error) {
        setError(`Rep range: ${parsed.error}`);
        return;
      }
      repRange = parsed.range;
    }
    setSaving(true);
    const data = { name, description, type, image, muscles, repRange, basePulleys: type === "cable" ? basePulleys : null };
    try {
      if (isEdit) {
        await updateExercise(id, data);
        goBack(`/exercises/${id}`); // back to the exercise page you came from
      } else {
        const newId = await addExercise(data);
        if (addToWorkout) {
          setPendingAdd(newId); // the workout adds it when you're back
          goBack("/workout");
        } else {
          navigate(`/exercises/${newId}`, { replace: true });
        }
      }
    } catch (err) {
      setError("Could not save: " + err.message);
      setSaving(false);
    }
  }

  if (loading) return null;

  return (
    <section>
      <BackLink to={isEdit ? `/exercises/${id}` : addToWorkout ? "/workout" : "/exercises"}>‹ Cancel</BackLink>
      <h1>{isEdit ? "Edit exercise" : "New exercise"}</h1>

      <form onSubmit={handleSubmit} className="form">
        <div className="field">
          <span className="label">Picture</span>
          <button
            type="button"
            className="photo-picker"
            onClick={() => fileInput.current.click()}
            disabled={processingImage}
          >
            {image ? (
              <ExerciseImage blob={image} name={name} className="photo-preview" />
            ) : (
              <span className="muted">{processingImage ? "Processing…" : "Tap to add a photo"}</span>
            )}
          </button>
          {/* On a phone, this opens a choice between the camera and the gallery. */}
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={handleImageChange} />
          {image && (
            <div className="row">
              <button type="button" className="btn btn-small" onClick={() => fileInput.current.click()}>
                Change photo
              </button>
              <button type="button" className="btn btn-small btn-danger" onClick={() => setImage(null)}>
                Remove photo
              </button>
            </div>
          )}
        </div>

        <label className="field">
          <span className="label">Name</span>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Bench Press"
            maxLength={60}
          />
        </label>

        <label className="field">
          <span className="label">Equipment</span>
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            {EXERCISE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </label>

        {type === "cable" && (
          <div className="field">
            <span className="label">Base cable station</span>
            <div className="segmented">
              {PULLEY_OPTIONS.map((p) => (
                <button key={p} type="button" className={basePulleys === p ? "active" : ""} onClick={() => setBasePulleys(p)}>
                  {stationLabel(p)}
                </button>
              ))}
            </div>
            <p className="muted small hint-text">
              The cable you normally use. Sets on the other station don’t count as your best;
              there the app estimates what weight to pick.
            </p>
          </div>
        )}

        <div className="field">
          <span className="label">Muscles {muscles.length > 0 && `(${muscles.length})`}</span>
          <MusclePicker value={muscles} onChange={setMuscles} />
        </div>

        {settings?.repRangeOn && (
          <div className="field">
            <span className="label">Rep range</span>
            <div className="segmented">
              <button type="button" className={!customRange ? "active" : ""} onClick={() => setCustomRange(false)}>
                Default ({formatRange({ min: settings.repMin, max: settings.repMax })})
              </button>
              <button type="button" className={customRange ? "active" : ""} onClick={() => {
                setCustomRange(true);
                if (!repMin) { setRepMin(String(settings.repMin)); setRepMax(String(settings.repMax)); }
              }}>
                Own range
              </button>
            </div>
            {customRange && (
              <div className="rep-range-inputs">
                <input className="input" inputMode="numeric" aria-label="Lowest reps" value={repMin}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setRepMin(e.target.value.replace(/\D/g, "").slice(0, 3))} />
                <span className="muted">to</span>
                <input className="input" inputMode="numeric" aria-label="Highest reps" value={repMax}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setRepMax(e.target.value.replace(/\D/g, "").slice(0, 3))} />
                <span className="muted">reps</span>
              </div>
            )}
          </div>
        )}

        <label className="field">
          <span className="label">Explanation</span>
          <textarea
            className="input"
            rows={6}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="How to perform it, cues, things to watch out for…"
          />
        </label>

        {error && <p className="error">{error}</p>}

        {/* Always visible at the bottom, also on this long form. */}
        <div className="sticky-bottom">
          <button type="submit" className="btn btn-primary btn-block" disabled={saving || processingImage}>
            {saving ? "Saving…" : isEdit ? "Save changes" : addToWorkout ? "Add exercise to workout" : "Add exercise"}
          </button>
        </div>
      </form>
    </section>
  );
}

// The form's values, to see if anything changed.
function snapshot(name, description, type, image, muscles, customRange, repMin, repMax, basePulleys) {
  return { name, description, type, image, muscles: [...muscles].sort().join(","), customRange, repMin, repMax, basePulleys };
}
function sameSnapshot(a, b) {
  return Object.keys(a).every((key) => a[key] === b[key]);
}
