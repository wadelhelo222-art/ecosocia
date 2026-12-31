// Network first, falling back to the last copy: fresh content online, the last edition offline.
const CACHE = "ecosocia-1";
const SHELL = ["./", "app.css", "fonts.css", "icons/icon-192.png", "app.js", "install.js", "manifest.webmanifest", ...["meta", "explainers", "qatar", "crossings", "facts", "ideas"].map(n => `data/${n}.json`)];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
