// BLOCK BALL offline helper: keeps a copy of the game so the installed app opens without internet.
// The game page is always fetched fresh when online (so updates arrive straight away); the saved copy is only used offline.
const CACHE = 'blockball-v2';
const ASSETS = ['./', 'block-ball.webmanifest', 'block-ball-icon-192.png', 'block-ball-icon-512.png', 'block-ball-icon-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (/fonts.(googleapis|gstatic).com$/.test(url.hostname)) {        // pixel fonts: keep a copy so the installed app looks right offline
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; })));
    return;
  }
  if (url.origin !== location.origin) return;                       // online-mode service (PeerJS) etc. goes straight to the internet
  if (req.mode === 'navigate') {                                    // the game itself: newest when online, saved copy when offline
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./', copy)); return r; })
      .catch(() => caches.match('./').then(r => r || caches.match(req))));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
