import { useEffect, useState } from "react";

// Shows a saved image Blob. Falls back to the first letter of the name.
export default function ExerciseImage({ blob, name = "", className = "" }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl); // free memory when no longer shown
  }, [blob]);

  if (!url) {
    return (
      <div className={`img-fallback ${className}`} aria-hidden="true">
        {name.trim().charAt(0).toUpperCase() || "?"}
      </div>
    );
  }
  return <img src={url} alt={name} className={className} />;
}
