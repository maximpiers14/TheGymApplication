import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";

// Android back button:
// 1. closes an open panel / question first,
// 2. on a sub-page: goes back one screen,
// 3. on a tab's main page: goes to Exercises, and from there closes the app.

export const TAB_ROOTS = ["/exercises", "/workout", "/history", "/body", "/settings"];

/** The tab a page belongs to: "/templates/3/edit" → "/workout" */
export function tabRootOf(path) {
  const first = "/" + (path.split("/")[1] ?? "");
  if (first === "/templates" || first === "/calculator") return "/workout";
  return TAB_ROOTS.includes(first) ? first : "/exercises";
}

/** Is there an earlier screen of this app to go back to? */
export const canGoBackInApp = () => (window.history.state?.idx ?? 0) > 0;

const handlers = []; // a stack: the most recently opened panel is handled first
let navigateFn = null;

/** Register something the back button should close. Returns a function to unregister. */
export function onBack(handler) {
  handlers.push(handler);
  return () => {
    const i = handlers.lastIndexOf(handler);
    if (i >= 0) handlers.splice(i, 1);
  };
}

/** The app gives us its navigate() so the back button can switch tabs. */
export function connectRouter(navigate) {
  navigateFn = navigate;
}

/** What "back" means when no panel is open. */
export function appBack() {
  // (On GitHub Pages the app lives in a folder, e.g. /TheGymApplication/exercises.)
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const path = window.location.pathname.slice(base.length) || "/";
  if (TAB_ROOTS.includes(path)) {
    if (path === "/exercises") {
      if (Capacitor.isNativePlatform()) App.exitApp();
    }
    else navigateFn?.("/exercises", { replace: true });
  } else if (canGoBackInApp()) {
    window.history.back();
  } else {
    navigateFn?.(tabRootOf(path), { replace: true });
  }
}

export function setupBackButton() {
  if (!Capacitor.isNativePlatform()) return; // only in the phone app
  App.addListener("backButton", () => {
    if (handlers.length) handlers[handlers.length - 1]();
    else appBack();
  });
}
