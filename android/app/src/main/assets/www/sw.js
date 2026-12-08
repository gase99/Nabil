/* NabzCoin Service Worker — offline shell (cache-first, versioned) */
const CACHE = "nabzcoin-v3";
const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/css/tokens.css",
  "./assets/css/app.css",
  "./assets/js/data.js",
  "./assets/js/charts.js",
  "./assets/js/app.js",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/maskable-512.png",
  "./assets/icons/apple-touch-icon.png",
  "./assets/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2",
  "./assets/fonts/ibm-plex-sans-arabic-latin-400-normal.woff2",
  "./assets/fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2",
  "./assets/fonts/ibm-plex-sans-arabic-latin-500-normal.woff2",
  "./assets/fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2",
  "./assets/fonts/ibm-plex-sans-arabic-latin-600-normal.woff2",
  "./assets/fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2",
  "./assets/fonts/ibm-plex-sans-arabic-latin-700-normal.woff2",
  "./assets/fonts/ibm-plex-mono-latin-500-normal.woff2",
  "./assets/fonts/ibm-plex-mono-latin-600-normal.woff2",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith("http")) return;
  // Network-first for documents so updates arrive; cache fallback offline.
  if (request.mode === "navigate") {
    e.respondWith(
      fetch(request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put("./index.html", copy));
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }
  // Cache-first for static assets (fonts fall back to network).
  e.respondWith(
    caches.match(request).then(hit => hit || fetch(request).then(res => {
      if (res.ok && new URL(request.url).origin === self.location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(request, copy));
      }
      return res;
    }).catch(() => caches.match("./index.html")))
  );
});
