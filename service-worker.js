// Our Story — offline support
//
// Strategy (v4 — Chapter IX release):
//  - Pages (navigations) and archive data (data/*.json): network first, so a
//    newly published memory or page appears immediately; the cached copy is
//    used only when offline.
//  - Everything else from this site (CSS, JS, images, fonts): served from
//    cache when present and refreshed in the background.
//  - Only successful, same-origin responses are cached.
//  - The archive homepage is the offline fallback for page navigations only,
//    never for images, scripts, or styles.
const CACHE_NAME = "our-story-v4";
const CORE = [
  "./",
  "./index.html",
  "./styles.css",
  "./script.js",
  "./data/memories.json",
  "./data/milestones.json",
  "./data/letters.json",
  "./images/hero-wedding.jpg",
  "./images/31stbday.jpg",
  "./images/heart.jpg",
  "./images/sevenyears.jpg",
  "./images/mothersday.jpg",
  "./images/32bday.png",
  "./anniversaries/nineyearanniversary/assets/cover.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))));
  self.clients.claim();
});

function cacheable(response) {
  return response && response.ok && response.type === "basic";
}

async function networkFirst(request, fallbackToHome) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (cacheable(response)) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (fallbackToHome) return (await cache.match("./index.html")) || Response.error();
    return Response.error();
  }
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request);
  const refresh = fetch(event.request)
    .then((response) => {
      if (cacheable(response)) cache.put(event.request, response.clone());
      return response;
    })
    .catch(() => cached || Response.error());
  if (cached) {
    event.waitUntil(refresh.catch(() => {}));
    return cached;
  }
  return refresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, true));
  } else if (url.pathname.endsWith(".json")) {
    event.respondWith(networkFirst(request, false));
  } else {
    event.respondWith(staleWhileRevalidate(event));
  }
});
