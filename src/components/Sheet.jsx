import { useEffect } from "react";
import { onBack } from "../utils/backButton";

// A panel that slides up from the bottom of the screen, like native mobile apps.
// closeOnBackdrop={false}: tapping outside does nothing (for panels with changes you could lose).
export default function Sheet({ title, onClose, children, footer, closeOnBackdrop = true }) {
  // Stop the page behind from scrolling while the sheet is open.
  useEffect(() => {
    const content = document.querySelector(".content");
    const previous = content?.style.overflow;
    if (content) content.style.overflow = "hidden";
    return () => {
      if (content) content.style.overflow = previous ?? "";
    };
  }, []);

  // Android back button closes the sheet instead of leaving the page.
  useEffect(() => onBack(onClose), [onClose]);

  return (
    <div className="sheet-backdrop" onClick={closeOnBackdrop ? onClose : undefined}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>×</button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-footer">{footer}</footer>}
      </div>
    </div>
  );
}
