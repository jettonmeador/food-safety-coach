// Hot & Cold service worker: precache everything, then serve from cache.
// The app makes no other network requests. Bump VERSION when files change:
// phones then show an "Update ready" bar and switch when the learner taps it.
const VERSION = 'hotcold-v2.0.0';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './fonts.css',
  './tokens.css',
  './components.css',
  './app.css',
  './js/content.js',
  './js/srs.js',
  './js/icons.js',
  './js/thermo.js',
  './js/sort.js',
  './js/match.js',
  './js/app.js',
  './fonts/fraunces-latin-wght-normal.woff2',
  './fonts/inter-latin-wght-normal.woff2',
  './icons/favicon.svg',
  './icons/icon-32.png',
  './icons/icon-96.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)));
});

// A new version waits until the learner taps "Update now" in the app.
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('hotcold-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Page loads: the cached app shell, so it opens with no signal.
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html', { ignoreSearch: true })
        .then(hit => hit || fetch(req))
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Everything else: cache first, then network (and keep a copy).
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
