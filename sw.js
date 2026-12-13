/* Bauble Burst - offline play. Online, every file comes from the network, so an update shows up on the
   next visit with no version number to bump. Offline (or when the network stalls), the saved copy is used. */
'use strict';
const CACHE = 'bauble-burst', WAIT = 4000;
const FILES = ['./', 'styles.css', 'audio.js', 'art.js', 'ornaments.js', 'bauble.js', 'game.js', 'gift/', 'manifest.webmanifest',
  'fonts/fredoka-latin.woff2', 'fonts/fredoka-latin-ext.woff2', 'fonts/mountains-of-christmas.woff2', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const saved = async () => {
    const c = await caches.open(CACHE);
    return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? c.match('./') : undefined);
  };
  const net = fetch(req).then(async res => {
    if (res.ok && !res.redirected && res.status === 200) { const copy = res.clone(); await (await caches.open(CACHE)).put(req, copy); }
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const slow = new Promise(r => setTimeout(r, WAIT, 'slow'));
    const first = await Promise.race([net.catch(() => 'down'), slow]);
    if (first !== 'down' && first !== 'slow') return first;
    return (await saved()) || net;
  })());
});
