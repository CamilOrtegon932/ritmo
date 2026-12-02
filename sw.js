/* Ritmo — service worker: la app abre al instante y funciona sin conexión.
   Estrategia: red primero para los archivos propios (siempre la última versión si hay internet),
   caché como respaldo. Firebase y otros dominios pasan directo. */
const CACHE = 'ritmo-v7';
const SHELL = [
  './', './index.html', './app.html', './manifest.webmanifest',
  './assets/css/app.css', './assets/css/landing.css',
  './assets/js/core.js', './assets/js/ui.js', './assets/js/view-today.js', './assets/js/view-calendar.js',
  './assets/js/view-board.js', './assets/js/view-habits.js', './assets/js/view-settings.js',
  './assets/js/firebase-config.js', './assets/js/sync.js', './assets/js/app.js',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./app.html')))
  );
});
