/* Price Map · service worker
   - Red primero para la app (index, js, css, manifest); caché si no hay conexión.
   - Caché primero para íconos, fuentes y librerías (vendor/).
   - Nunca cachea /datos/ (los datos cifrados se bajan siempre de la red y la app los guarda en IndexedDB). */
const VERSION = 'v1.3';
const CACHE = 'pricemap-' + VERSION;
const SHELL = ['./', 'index.html', 'pm.js', 'pm.css', 'manifest.webmanifest', 'fonts/fonts.css',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-32.png', 'vendor/xlsx.full.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('pricemap-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => { if (e.data === 'activar') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/datos/')) return;            // nunca cachear datos
  const estatico = /\/(icons|fonts|vendor)\//.test(url.pathname);
  if (estatico) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return res;
    })));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
