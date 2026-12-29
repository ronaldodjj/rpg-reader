/* Guarda la aplicación en el dispositivo para que abra sin conexión.
   vite.config.js sustituye __VERSION__ y __FILES__ al compilar. */
const PREFIX = 'rpg-reader-app-', CACHE = PREFIX + '__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const saved = key => caches.open(CACHE).then(c => c.match(key, { ignoreVary: true }));
  if (request.mode === 'navigate') {
    // Con conexión, siempre la última versión; sin ella, la guardada.
    e.respondWith(fetch(request).catch(() => saved('./')));
  } else {
    e.respondWith(saved(request).then(hit => hit || fetch(request)));
  }
});
