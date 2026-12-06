import { useEffect, useLayoutEffect, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { appBack, canGoBackInApp, onBack, TAB_ROOTS } from "../utils/backButton";
import { confirmDialog } from "./dialog";

// ---------------------------------------------------------------- going back

/** Go back one screen, like the phone's back button. Without history: go to `fallback`. */
export function useGoBack() {
  const navigate = useNavigate();
  return (fallback = "/exercises") => {
    if (canGoBackInApp()) navigate(-1);
    else navigate(fallback, { replace: true });
  };
}

/** "‹ Exercises" at the top of a page: goes BACK (it doesn't add a new screen). */
export function BackLink({ to, children }) {
  const goBack = useGoBack();
  return (
    <a href={to} className="back" onClick={async (event) => {
      event.preventDefault();
      if (await canLeave()) goBack(to);
    }}>
      {children}
    </a>
  );
}

// ---------------------------------------------------------------- unsaved changes

let guard = null; // () => Promise<boolean>, set while a form has unsaved changes

/** Ask "Discard changes?" before leaving this page while `dirty` is true. */
export function useLeaveGuard(dirty) {
  useEffect(() => {
    if (!dirty) return undefined;
    const ask = () => confirmDialog({
      title: "Discard changes?",
      message: "You have changes that are not saved yet.",
      confirmLabel: "Discard", cancelLabel: "Keep editing", danger: true,
    });
    guard = ask;
    // The phone's back button asks too.
    const off = onBack(async () => {
      if (!(await ask())) return;
      off();
      guard = null;
      appBack();
    });
    return () => {
      off();
      if (guard === ask) guard = null;
    };
  }, [dirty]);
}

/** Resolves true when it's OK to leave the page (no unsaved changes, or you chose Discard). */
export async function canLeave() {
  if (!guard) return true;
  const ok = await guard();
  if (ok) guard = null;
  return ok;
}

// ---------------------------------------------------------------- remembered values

const memory = new Map();

/** Like useState, but the value is remembered while the app is open (e.g. list filters). */
export function useRemembered(key, initial) {
  const [value, setValue] = useState(() => (memory.has(key) ? memory.get(key) : initial));
  useEffect(() => {
    memory.set(key, value);
  }, [key, value]);
  return [value, setValue];
}

// An exercise created from the workout's "Add exercise" panel, to add when you're back.
let pendingAdd = null;
export const setPendingAdd = (exerciseId) => { pendingAdd = exerciseId; };
export function takePendingAdd() {
  const id = pendingAdd;
  pendingAdd = null;
  return id;
}

// ---------------------------------------------------------------- scroll position

const positions = new Map(); // history entry → scroll position
const tabPositions = new Map(); // tab main page → last scroll position

/**
 * New page → start at the top. Back → the same spot as before.
 * Switching to a tab → where you were on that tab.
 */
export function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    const box = document.querySelector(".content");
    if (!box) return undefined;
    const isTab = TAB_ROOTS.includes(location.pathname);
    const target = navigationType === "POP"
      ? positions.get(location.key) ?? (isTab ? tabPositions.get(location.pathname) : 0) ?? 0
      : isTab ? tabPositions.get(location.pathname) ?? 0 : 0;

    // The page may still be loading (short), so keep trying for a moment.
    let frames = 0;
    let frame = 0;
    let stopped = false;
    const stop = () => { stopped = true; cancelAnimationFrame(frame); };
    const restore = () => {
      if (stopped) return;
      box.scrollTop = target;
      if (Math.abs(box.scrollTop - target) > 2 && frames++ < 60) frame = requestAnimationFrame(restore);
    };
    restore();

    const save = () => {
      positions.set(location.key, box.scrollTop);
      if (isTab) tabPositions.set(location.pathname, box.scrollTop);
    };
    // If you start scrolling yourself, stop restoring.
    box.addEventListener("touchstart", stop, { passive: true });
    box.addEventListener("wheel", stop, { passive: true });
    box.addEventListener("scroll", save, { passive: true });
    return () => {
      stop();
      box.removeEventListener("touchstart", stop);
      box.removeEventListener("wheel", stop);
      box.removeEventListener("scroll", save);
    };
  }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

// ---------------------------------------------------------------- keyboard

/**
 * Android's WebView forgets to move sticky bars when the page area changes size
 * (e.g. the tab bar comes back), leaving a Save button behind the tab bar.
 * Switching them off and on again makes it place them correctly.
 */
function refreshStickyBars() {
  requestAnimationFrame(() => {
    for (const bar of document.querySelectorAll(".sticky-top, .sticky-bottom")) {
      bar.style.position = "static";
      void bar.offsetHeight; // apply it now
      bar.style.position = "";
    }
  });
}

/** Hides the tab bar while you type (the keyboard needs the space). Phones only. */
export function useHideTabsWhileTyping() {
  useEffect(() => {
    if (!window.matchMedia?.("(pointer: coarse)").matches) return undefined;
    const isTyping = (el) =>
      el?.matches?.("textarea, input:not([type=date]):not([type=file]):not([type=checkbox]):not([type=radio]):not([type=button])");
    // The keyboard is open when the screen got clearly shorter than its full height.
    let fullHeight = window.innerHeight;
    const keyboardOpen = () => window.innerHeight < fullHeight - 150;
    const update = () => {
      if (!isTyping(document.activeElement)) fullHeight = Math.max(fullHeight, window.innerHeight);
      const typing = isTyping(document.activeElement) && keyboardOpen();
      if (typing === document.body.classList.contains("typing")) return;
      document.body.classList.toggle("typing", typing);
      refreshStickyBars();
    };
    const onFocusOut = () => setTimeout(update, 50); // focus may jump to the next box
    const onResize = () => {
      fullHeight = Math.max(fullHeight, window.innerHeight);
      update();
    };
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", onFocusOut);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", onFocusOut);
      window.removeEventListener("resize", onResize);
    };
  }, []);
}
