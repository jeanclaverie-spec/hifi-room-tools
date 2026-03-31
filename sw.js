/* HiFi Room Analyzer — Service Worker
   Provides offline caching for all app files. */

const CACHE_NAME = 'hifi-analyzer-v2';
const CACHED_FILES = [
  './index.html',
  './room_analyzer.html',
  './sweep_generator.html',
  './manifest.json',
  './manifest-generator.json',
  './icon.svg',
];

// Install: pre-cache all app files
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CACHED_FILES))
      .then(() => self.skipWaiting())
  );
});

// Activate: delete old cache versions
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: serve from cache, fall back to network, update cache in background
self.addEventListener('fetch', event => {
  // Only handle GET requests for same-origin resources
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      const networkFetch = fetch(event.request).then(response => {
        // Update cache with fresh copy if valid response
        if (response && response.status === 200 && response.type === 'basic') {
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, response.clone()));
        }
        return response;
      }).catch(() => null);

      // Return cached immediately if available, otherwise wait for network
      return cached || networkFetch;
    })
  );
});
