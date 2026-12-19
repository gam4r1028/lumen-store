const BASE = new URL(".", self.registration.scope).pathname;
const CACHE = "lumen-shell-v2";
const SHELL = ["", "index.html", "css/style.css", "js/app.js", "js/config.js", "js/data.js", "manifest.webmanifest", "data/catalog.json", "data/apps.json", "data/featured.json", "data/settings.json", "icons/lumen-512.png", "icons/lumen-180.png"].map(path => BASE + path);
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL))));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))));
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
    if (response.ok && new URL(event.request.url).pathname.startsWith(BASE)) caches.open(CACHE).then(cache => cache.put(event.request, response.clone()));
    return response;
  }).catch(() => event.request.mode === "navigate" ? caches.match(BASE) : Response.error())));
});
