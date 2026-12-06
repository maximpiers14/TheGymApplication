import { Capacitor } from "@capacitor/core";

/**
 * The web version (e.g. on an iPhone home screen) keeps a copy of the app on the phone,
 * so it also opens without internet. Not needed in the Android app (it is already on the phone).
 */
export function registerOfflineSupport() {
  if (Capacitor.isNativePlatform() || !import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
