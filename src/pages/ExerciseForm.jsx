import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { addExercise, EXERCISE_TYPES, getExercise, updateExercise } from "../db/exercises";
import { compressImage } from "../utils/image";
import ExerciseImage from "../components/ExerciseImage";
import MusclePicker from "../components/MusclePicker";

// Used for both "Add exercise" (/exercises/new) and "Edit exercise" (/exercises/:id/edit).
export default function ExerciseForm() {
  const params = useParams();
  const isEdit = params.id !== undefined;
  const id = Number(params.id);
  const navigate = useNavigate();
  const fileInput = useRef(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("barbell");
  const [image, setImage] = useState(null);
  const [muscles, setMuscles] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [processingImage, setProcessingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // When editing, load the existing exercise into the form.
  useEffect(() => {
    if (!isEdit) return;
    getExercise(id).then((ex) => {
      if (!ex) {
        navigate("/exercises", { replace: true });
        return;
      }
      setName(ex.name);
      setDescription(ex.description ?? "");
      setType(ex.type ?? "other");
      setImage(ex.image ?? null);
      setMuscles(ex.muscles ?? []);
      setLoading(false);
    });
  }, [isEdit, id, navigate]);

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
    setSaving(true);
    const data = { name, description, type, image, muscles };
    try {
      if (isEdit) {
        await updateExercise(id, data);
        navigate(`/exercises/${id}`, { replace: true });
      } else {
        const newId = await addExercise(data);
        navigate(`/exercises/${newId}`, { replace: true });
      }
    } catch (err) {
      setError("Could not save: " + err.message);
      setSaving(false);
    }
  }

  if (loading) return null;

  return (
    <section>
      <Link to={isEdit ? `/exercises/${id}` : "/exercises"} className="back">‹ Cancel</Link>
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

        <div className="field">
          <span className="label">Muscles {muscles.length > 0 && `(${muscles.length})`}</span>
          <MusclePicker value={muscles} onChange={setMuscles} />
        </div>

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

        <button type="submit" className="btn btn-primary btn-block" disabled={saving || processingImage}>
          {saving ? "Saving…" : isEdit ? "Save changes" : "Add exercise"}
        </button>
      </form>
    </section>
  );
}
