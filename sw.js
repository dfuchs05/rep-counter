// Offline-Cache. Bei Änderungen an der App die Versionsnummer erhöhen.
const V = 'wdh-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Seite selbst: erst Netz (für Updates), sonst Cache
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const cp = res.clone();
        caches.open(V).then(c => c.put('./index.html', cp));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Alles andere (Icons, Schrift): erst Cache, sonst Netz und merken
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') {
        const cp = res.clone();
        caches.open(V).then(c => c.put(req, cp));
      }
      return res;
    }))
  );
});
