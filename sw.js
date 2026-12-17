// Hot & Cold service worker: precache everything, then serve from cache.
// The app makes no other network requests. Bump VERSION when files change:
// phones then show an "Update ready" bar and switch when the learner taps it.
const VERSION = 'hotcold-v3.0.1';
const FILES = [
  './',
  './index.html',
  './manager.html',
  './manager.css',
  './js/manager.js',
  './assets/logo-lockup.svg',
  './favicon.ico',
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

// Versions before 2.0 had no "Update ready" bar, so their pages can never ask
// a waiting worker to take over. When one of those is installed, take over
// at once and reload its open pages (a one-time move to the new update flow).
const isLegacy = keys => keys.some(k => /^hotcold-v1\./.test(k));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // cache: 'reload' skips the browser's HTTP cache, so a new version never
    // stores an older copy of a file it fetched a few minutes ago.
    await cache.addAll(FILES.map(url => new Request(url, { cache: 'reload' })));
    if (isLegacy(await caches.keys())) await self.skipWaiting();
  })());
});

// A new version waits until the learner taps "Update now" in the app.
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const legacy = isLegacy(keys);
    await Promise.all(keys.filter(k => k.startsWith('hotcold-') && k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
    if (legacy) {
      // Reload version 1 pages, which have no update bar. Don't wait for the
      // reloads here: their requests can't be answered until activation ends.
      const wins = await self.clients.matchAll({ type: 'window' });
      wins.forEach(w => w.navigate(w.url).catch(() => null));
    }
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Page loads: the cached app shell, so it opens with no signal.
  if (req.mode === 'navigate') {
    event.respondWith(
      // The page asked for (such as manager.html), or the app shell for anything else.
      caches.match(req, { ignoreSearch: true })
        .then(hit => hit || caches.match('./index.html', { ignoreSearch: true }))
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
