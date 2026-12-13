// Service worker for the Workout Library. Version: 53637739
// Cache-first for the app files (so it opens instantly and offline), with every
// release stored as one complete set so index.html and data.js can never mix.
const VER = '53637739';
const CACHE = 'workout-lib-' + VER;
const FONTS = 'wl-fonts';
const CORE = [
  './',
  'index.html',
  'data.js?v=' + VER,
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'barlow-condensed-latin-500-normal.woff2',
  'barlow-condensed-latin-600-normal.woff2',
  'barlow-condensed-latin-700-normal.woff2',
  'barlow-condensed-latin-800-normal.woff2',
  'instrument-serif-latin-400-normal.woff2',
  'instrument-serif-latin-400-italic.woff2',
  'inter-latin-wght-normal.woff2'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('workout-lib-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(FONTS).then((c) =>
        c.match(req).then((hit) => {
          const net = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
          return hit || net;
        })
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(req).then((hit) => {
        if (hit) return hit;
        return fetch(req).catch(() => {
          if (req.mode === 'navigate') return c.match('index.html').then((r) => r || c.match('./'));
          return Response.error();
        });
      })
    )
  );
});
