
const CACHE_NAME = "nica-task-manager-v1";

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./pwa.js",
  "./style.css",
  "./script.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

// Install and cache application files
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache =>
        cache.addAll(APP_SHELL).catch(() => {
          return cache.addAll([
            "./",
            "./index.html",
            "./manifest.webmanifest",
            "./pwa.js",
            "./icons/icon-192.png",
            "./icons/icon-512.png"
          ]);
        })
      )
      .then(() => self.skipWaiting())
  );
});

// Activate service worker
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Handle offline requests
self.addEventListener("fetch", event => {

  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request)
      .then(cached => {

        const networkFetch = fetch(event.request)
          .then(response => {

            if (response && response.ok) {
              const copy = response.clone();

              caches.open(CACHE_NAME)
                .then(cache => cache.put(event.request, copy));
            }

            return response;
          });

        return cached || networkFetch.catch(() => {

          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }

          return cached;
        });

      })
  );
});
