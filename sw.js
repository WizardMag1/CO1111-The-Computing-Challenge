/* CyberQuest Service Worker — Offline Shell Support */
const CACHE_NAME = 'cysserquesadsaasst-sssskssdasfsdhell2s';
const SHELL_ASSETS = [
  './',
  './index.html',
  './app.html',
  './test.html',
  './notes.html',
  './leaderboard.html',
  './leaderboard.js',
  './css/styles.css',
  './app.js',
  './utils.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(SHELL_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Let Code Cyprus API calls bypass cache (always fresh network requests)
  if (event.request.url.includes('codecyprus.org')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});
