const CACHE_NAME = "kronologia-pwa-v4";

const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/logo.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(
        APP_SHELL.map(url => new Request(url, {cache: "reload"}))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key =>
          key.startsWith("kronologia-pwa-v") &&
          key !== CACHE_NAME
        ).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  // Excluir GoatCounter y recursos externos
  if (
    url.origin !== self.location.origin ||
    !url.href.startsWith(self.registration.scope)
  ) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request);

    if (cached) return cached;

    try {
      const response = await fetch(event.request);

      if (response.ok && response.type === "basic") {
        await cache.put(
          event.request,
          response.clone()
        ).catch(() => {});
      }

      return response;

    } catch (error) {
      if (event.request.mode === "navigate") {
        return (await cache.match("./index.html")) ||
          Response.error();
      }

      return Response.error();
    }
  })());
});