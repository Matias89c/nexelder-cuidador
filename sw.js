// Scope-specific offline cache. Cache only the fixed public shell, never arbitrary requests.
const PREFIX = "nexelder-cuidador:" + self.registration.scope + ":";
const VERSION = PREFIX + "v3";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-512.png", "fonts/inter.woff2"];
const URLS = new Set(FILES.map(path => new URL(path, self.registration.scope).href));
self.addEventListener("install", event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll([...URLS])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => (key.startsWith(PREFIX) && key !== VERSION) || /^cuidador-v[12]$/.test(key))
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || !URLS.has(event.request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const response = await fetch(event.request);
      if (response.ok && response.type === "basic" && URLS.has(response.url)) await cache.put(event.request, response.clone());
      return response.ok ? response : (await cache.match(event.request)) || response;
    } catch (error) { return (await cache.match(event.request)) || Response.error(); }
  })());
});
