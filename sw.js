const CACHE_NAME = "muzictime-shell-v117";
const SHELL_URLS = [
  "/muzictime/",
  "/muzictime/index.html",
  "/muzictime/manifest.json",
  "/muzictime/icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== "muzictime-offline-audio")
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.redirect === "manual") return;

  const url = new URL(req.url);

  if (url.pathname.startsWith("/muzictime/api/files/")) {
    event.respondWith(
      fetch(req).catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  if (url.pathname.startsWith("/muzictime/api/") || url.pathname.startsWith("/api/")) {
    return;
  }

  event.respondWith(
    fetch(req, { redirect: "follow" })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || caches.match("/muzictime/"))
      )
  );
});
