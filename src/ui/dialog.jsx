import { useEffect, useRef, useState } from "react";
import { createStore, useStore } from "./store";
import { onBack } from "../utils/backButton";

// In-app questions ("Delete this?", "Name?") in the app's own style,
// instead of the browser's plain confirm() / prompt() boxes.

const queue = createStore([]);
let nextId = 1;

function open(dialog) {
  return new Promise((resolve) => queue.set((list) => [...list, { ...dialog, id: nextId++, resolve }]));
}

/**
 * Ask a yes/no question. Resolves true (confirmed) or false.
 * confirmDialog({ title, message, confirmLabel: "Delete", danger: true })
 */
export function confirmDialog(options) {
  return open({ kind: "confirm", ...options });
}

/** Ask for a bit of text. Resolves the text, or null when cancelled. */
export function promptDialog(options) {
  return open({ kind: "prompt", ...options });
}

/** Put this once in the app: shows the questions, one at a time. */
export function DialogHost() {
  const list = useStore(queue);
  const dialog = list[0];
  if (!dialog) return null;
  return <Dialog key={dialog.id} dialog={dialog} />;
}

function Dialog({ dialog }) {
  const isPrompt = dialog.kind === "prompt";
  const [text, setText] = useState(dialog.initial ?? "");
  const inputRef = useRef(null);

  function close(result) {
    queue.set((list) => list.slice(1));
    dialog.resolve(result);
  }
  const cancel = () => close(isPrompt ? null : false);

  // Android back button = Cancel.
  useEffect(() => onBack(cancel)); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isPrompt) inputRef.current?.select();
  }, [isPrompt]);

  function submit(event) {
    event.preventDefault();
    if (isPrompt) {
      if (!text.trim()) return;
      close(text.trim());
    } else {
      close(true);
    }
  }

  return (
    <div className="dialog-backdrop" onClick={cancel}>
      <form className="dialog" role="alertdialog" aria-modal="true" aria-label={dialog.title}
        onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        {dialog.title && <h2>{dialog.title}</h2>}
        {dialog.message && <p className="muted">{dialog.message}</p>}
        {isPrompt && (
          <input ref={inputRef} className="input" value={text} placeholder={dialog.placeholder}
            maxLength={dialog.maxLength ?? 60} autoFocus onChange={(e) => setText(e.target.value)} />
        )}
        <div className="dialog-buttons">
          <button type="button" className="btn" onClick={cancel}>{dialog.cancelLabel ?? "Cancel"}</button>
          <button type="submit" className={`btn ${dialog.danger ? "btn-danger-solid" : "btn-primary"}`}
            disabled={isPrompt && !text.trim()}>
            {dialog.confirmLabel ?? "OK"}
          </button>
        </div>
      </form>
    </div>
  );
}
