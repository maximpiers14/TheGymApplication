import { createStore, useStore } from "./store";

// A short message at the bottom of the screen, e.g. "Set deleted · Undo".

const current = createStore(null);
let timer = null;
let nextId = 1;

export function showToast({ text, actionLabel, onAction, duration = 5000 }) {
  clearTimeout(timer);
  const id = nextId++;
  current.set({ id, text, actionLabel, onAction });
  timer = setTimeout(() => hideToast(id), duration);
}

/** Hides the message (only that one, when an id is given). */
export function hideToast(id) {
  if (id == null || current.get()?.id === id) current.set(null);
}

export function ToastHost() {
  const toast = useStore(current);
  if (!toast) return null;
  return (
    <div className="toast" role="status">
      <span>{toast.text}</span>
      {toast.actionLabel && (
        <button type="button" className="toast-action" onClick={() => { hideToast(); toast.onAction?.(); }}>
          {toast.actionLabel}
        </button>
      )}
    </div>
  );
}
