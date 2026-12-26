// Forja: permite abrir la app sin conexión. Página: red primero. Guía visual: caché primero.
const CACHE = "forja-v15";
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(async c => {
  await c.add("./");
  await c.add("guia.js").catch(() => {}); // la app funciona sin la guía
}).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith("forja-") && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put("./", copy)); }
      return r;
    }).catch(() => caches.match("./")));
  } else if (new URL(e.request.url).pathname.endsWith("/guia.js")) {
    e.respondWith(caches.match("guia.js").then(hit => hit || fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put("guia.js", copy)); }
      return r;
    })));
  }
});
