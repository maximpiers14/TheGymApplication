import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";

// Android back button: first closes an open panel (sheet), then goes back a screen,
// and only closes the app when there is nowhere to go back to.

const handlers = []; // a stack: the most recently opened panel is handled first

/** Register something the back button should close. Returns a function to unregister. */
export function onBack(handler) {
  handlers.push(handler);
  return () => {
    const i = handlers.lastIndexOf(handler);
    if (i >= 0) handlers.splice(i, 1);
  };
}

export function setupBackButton() {
  if (!Capacitor.isNativePlatform()) return; // only in the phone app
  App.addListener("backButton", ({ canGoBack }) => {
    if (handlers.length) handlers[handlers.length - 1]();
    else if (canGoBack) window.history.back();
    else App.exitApp();
  });
}
