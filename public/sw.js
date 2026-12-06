// Offline support for the web version (see src/utils/offline.js).
// The build fills in FILES (every file of the app) and VERSION.
const FILES = [];
const VERSION = "dev";
const CACHE = `gym-tracker-${VERSION}`;
const url = (path) => new URL(path, self.registration.scope).href;

// Save the whole app on the phone.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map(url))).then(() => self.skipWaiting()));
});

// A new version: remove the old copy.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("gym-tracker-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  // Pages: try the internet first (to get updates), without internet use the saved app.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match(url("index.html")))
    );
    return;
  }
  // Files (code, icons): the saved copy, else download and save it.
  event.respondWith(
    caches.match(request).then((hit) => hit ?? fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
      }
      return response;
    }))
  );
});
