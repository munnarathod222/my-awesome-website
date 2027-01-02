/* Jai Bhavani Cargo PWA Service Worker (Network-first pass-through + Highway Offline Fallback) */
const SW_VERSION = 'jbc-pwa-v37-20270102';
const OFFLINE_CACHE = 'jbc-offline-' + SW_VERSION;
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(OFFLINE_CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: 'reload' })))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== OFFLINE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.open(OFFLINE_CACHE).then((c) => c.match(OFFLINE_URL))
      )
    );
  }
});
